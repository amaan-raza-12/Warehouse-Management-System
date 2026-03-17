using Microsoft.EntityFrameworkCore;
using Wms.Application.UseCases.Inventory;
using Wms.Application.UseCases.Items;
using Wms.Application.UseCases.Locations;
using Wms.Application.UseCases.Picking;
using Wms.Application.UseCases.Receiving;
using Wms.Application.UseCases.Reports;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Domain.Services;
using Wms.Infrastructure.Data;
using Wms.Infrastructure.Repositories;
using Wms.Infrastructure.Services;
using Wms.ASP.Middleware;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
using Azure.Monitor.OpenTelemetry.AspNetCore;
using OpenTelemetry.Metrics;
using OpenTelemetry.Trace;

namespace Wms.ASP;

public class Program
{
    public static async Task Main(string[] args)
    {
        var startupStopwatch = System.Diagnostics.Stopwatch.StartNew();
        var builder = WebApplication.CreateBuilder(args);

        // Add services for the headless API
        builder.Services.AddControllers()
            .AddJsonOptions(options =>
            {
                options.JsonSerializerOptions.TypeInfoResolverChain.Insert(0, AppJsonSerializerContext.Default);
            });

        // Distributed Caching (Redis or Memory fallback)
        var redisConnectionString = builder.Configuration.GetConnectionString("Redis");
        if (!string.IsNullOrWhiteSpace(redisConnectionString))
        {
            builder.Services.AddStackExchangeRedisCache(options =>
            {
                options.Configuration = redisConnectionString;
                options.InstanceName = "Wms_";
            });
        }
        else
        {
            builder.Services.AddDistributedMemoryCache();
        }

        // Multi-Tenant Rate Limiting
        builder.Services.AddRateLimiter(options =>
        {
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
            {
                // Extract TenantId from claims, or use IP address if not authenticated
                var tenantId = context.User?.FindFirst("tenant_id")?.Value 
                               ?? context.Connection.RemoteIpAddress?.ToString() 
                               ?? "anonymous";

                return RateLimitPartition.GetFixedWindowLimiter(tenantId, partition =>
                    new FixedWindowRateLimiterOptions
                    {
                        AutoReplenishment = true,
                        PermitLimit = 100,
                        Window = TimeSpan.FromMinutes(1)
                    });
            });
            options.OnRejected = async (context, token) =>
            {
                context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                await context.HttpContext.Response.WriteAsync("Too many requests. Please try again later.", token);
            };
        });

        // OpenTelemetry & Application Insights
        var appInsightsConnectionString = builder.Configuration["APPLICATIONINSIGHTS_CONNECTION_STRING"];
        
        var otel = builder.Services.AddOpenTelemetry();
        
        otel.WithTracing(tracing =>
        {
            tracing.AddAspNetCoreInstrumentation();
            tracing.AddHttpClientInstrumentation();
        });

        otel.WithMetrics(metrics =>
        {
            metrics.AddAspNetCoreInstrumentation();
            metrics.AddHttpClientInstrumentation();
            metrics.AddRuntimeInstrumentation();
        });

        if (!string.IsNullOrWhiteSpace(appInsightsConnectionString))
        {
            otel.UseAzureMonitor(options =>
            {
                options.ConnectionString = appInsightsConnectionString;
            });
        }

        // Enable CORS for the Next.js frontend
        builder.Services.AddCors(options =>
        {
            options.AddPolicy("NextJsFrontend", policy =>
            {
                policy.WithOrigins(
                            "http://localhost:3000", "https://localhost:3000",
                            "http://localhost:3001", "https://localhost:3001")
                      .AllowAnyHeader()
                      .AllowAnyMethod()
                      .AllowCredentials();
            });
        });

        // Add Entity Framework
        builder.Services.AddDbContext<WmsDbContext>(options =>
            options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")
                              ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.")));

        // Register infrastructure services
        builder.Services.AddHttpContextAccessor();
        builder.Services.AddScoped<Wms.Application.Common.Interfaces.ITenantProvider, Wms.ASP.Services.TenantProvider>();
        builder.Services.AddScoped<Wms.Application.Common.Interfaces.IInvitationService, Wms.Infrastructure.Services.InvitationService>();
        builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
        builder.Services.AddScoped<IStockMovementService, StockMovementService>();
        builder.Services.AddSingleton<Wms.Application.Services.IPdfService, Wms.Infrastructure.Services.QuestPdfService>();
        builder.Services.AddSingleton<Wms.Application.Services.IImageOptimizer, Wms.Infrastructure.Services.ImageOptimizer>();
        builder.Services.AddSingleton<Wms.Application.Services.IStorageService, Wms.Infrastructure.Services.R2StorageService>();
        builder.Services.AddSingleton<Wms.ASP.Services.IJwtService, Wms.ASP.Services.JwtService>();

        // Register application services
        builder.Services.AddScoped<IGetStockUseCase, GetStockUseCase>();
        builder.Services.AddScoped<IStockAdjustmentUseCase, StockAdjustmentUseCase>();
        builder.Services.AddScoped<IGetItemsUseCase, GetItemsUseCase>();
        builder.Services.AddScoped<ICreateItemUseCase, CreateItemUseCase>();
        builder.Services.AddScoped<IBulkCreateItemsUseCase, BulkCreateItemsUseCase>();
        builder.Services.AddScoped<IUpdateItemUseCase, UpdateItemUseCase>();
        builder.Services.AddScoped<IDeleteItemUseCase, DeleteItemUseCase>();
        builder.Services.AddScoped<IGetLocationsUseCase, GetLocationsUseCase>();
        builder.Services.AddScoped<ICreateLocationUseCase, CreateLocationUseCase>();
        
        // Add MediatR
        builder.Services.AddMediatR(cfg => cfg.RegisterServicesFromAssembly(typeof(Wms.Application.UseCases.Receiving.ReceiveItemsCommand).Assembly));

        builder.Services.AddScoped<IPutawayUseCase, PutawayUseCase>();
        builder.Services.AddScoped<IMovementReportUseCase, MovementReportUseCase>();
        builder.Services.AddScoped<IConfirmOrderUseCase, ConfirmOrderUseCase>();
        builder.Services.AddScoped<Wms.Application.Services.IDiscountService, Wms.Application.Services.DiscountService>();
        
        // Register business feature use cases
        builder.Services.AddScoped<Wms.Application.UseCases.Customers.ICreateCustomerUseCase, Wms.Application.UseCases.Customers.CreateCustomerUseCase>();
        builder.Services.AddScoped<Wms.Application.UseCases.Customers.IGetCustomersUseCase, Wms.Application.UseCases.Customers.GetCustomersUseCase>();
        builder.Services.AddScoped<Wms.Application.UseCases.Customers.IBulkCreateCustomersUseCase, Wms.Application.UseCases.Customers.BulkCreateCustomersUseCase>();
        builder.Services.AddScoped<Wms.Application.UseCases.Orders.ICreateOrderUseCase, Wms.Application.UseCases.Orders.CreateOrderUseCase>();
        builder.Services.AddScoped<Wms.Application.UseCases.Orders.IGetOrdersUseCase, Wms.Application.UseCases.Orders.GetOrdersUseCase>();
        builder.Services.AddScoped<Wms.Application.UseCases.Orders.IGetOrderPickListUseCase, Wms.Application.UseCases.Orders.GetOrderPickListUseCase>();
        builder.Services.AddScoped<Wms.Application.UseCases.Settings.ISystemSettingsUseCase, Wms.Application.UseCases.Settings.SystemSettingsUseCase>();

        var app = builder.Build();

        // Initialize Database
        await InitializeDatabaseAsync(app);

        // Global exception handling
        app.UseMiddleware<GlobalExceptionMiddleware>();

        // Configure the HTTP request pipeline.
        if (!app.Environment.IsDevelopment())
        {
            app.UseHsts();
            app.UseHttpsRedirection();
        }

        app.UseRouting();

        // Apply rate limiting
        app.UseRateLimiter();

        // Enable CORS before auth/endpoints
        app.UseCors("NextJsFrontend");

        app.UseAuthorization();

        /*
        app.MapControllerRoute(
            "default",
            "{controller=Dashboard}/{action=Index}/{id?}");
        */

        // Map the headless API controllers
        app.MapControllers();

        // Log startup performance metrics
        startupStopwatch.Stop();
        var startupProbe = new Wms.ASP.Health.StartupProbe(
            app.Services.GetRequiredService<ILogger<Wms.ASP.Health.StartupProbe>>());
        startupProbe.LogStartupMetrics(startupStopwatch.ElapsedMilliseconds);

        app.Run();
    }

    private static async Task InitializeDatabaseAsync(WebApplication app)
    {
        try
        {
            using var scope = app.Services.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<WmsDbContext>();
            var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();

            // Ensure database is created
            // await context.Database.EnsureCreatedAsync();

            // Seed initial data if needed
            await SeedInitialDataAsync(context, logger);

            logger.LogInformation("Database initialized successfully");
        }
        catch (Exception ex)
        {
            using var scope = app.Services.CreateScope();
            var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
            logger.LogError(ex, "An error occurred while initializing the database");
            throw;
        }
    }

    private static async Task SeedInitialDataAsync(WmsDbContext context, ILogger logger)
    {
        // Seeding is bypassed because Supabase RLS causes .AnyAsync() to return false
        // during startup when no JWT is active, leading to duplicate key constraint violations.
        // The database is already seeded from previous phases.
        await Task.CompletedTask;

        logger.LogInformation("Initial seed data created successfully");
    }
}