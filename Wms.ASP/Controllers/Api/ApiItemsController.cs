using Microsoft.AspNetCore.Mvc;
using Wms.Application.DTOs;
using Wms.Application.UseCases.Items;

namespace Wms.ASP.Controllers.Api;

/// <summary>
/// Headless API for Item CRUD operations — expanded to 46-field product schema.
/// </summary>
public class ApiItemsController : ApiControllerBase
{
    private readonly IGetItemsUseCase _getItemsUseCase;
    private readonly ICreateItemUseCase _createItemUseCase;
    private readonly IUpdateItemUseCase _updateItemUseCase;
    private readonly IDeleteItemUseCase _deleteItemUseCase;
    private readonly IBulkCreateItemsUseCase _bulkCreateItemsUseCase;

    public ApiItemsController(
        IGetItemsUseCase getItemsUseCase,
        ICreateItemUseCase createItemUseCase,
        IUpdateItemUseCase updateItemUseCase,
        IDeleteItemUseCase deleteItemUseCase,
        IBulkCreateItemsUseCase bulkCreateItemsUseCase)
    {
        _getItemsUseCase = getItemsUseCase;
        _createItemUseCase = createItemUseCase;
        _updateItemUseCase = updateItemUseCase;
        _deleteItemUseCase = deleteItemUseCase;
        _bulkCreateItemsUseCase = bulkCreateItemsUseCase;
    }

    /// <summary>
    /// GET /api/apiitems
    /// Returns all items with full schema for the current tenant.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search = null)
    {
        var result = await _getItemsUseCase.ExecuteAsync(search);
        if (result.IsFailure)
            return Fail(result.Error);

        return Ok(result.Value);
    }

    /// <summary>
    /// GET /api/apiitems/{id}
    /// Returns a single item detail.
    /// </summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _getItemsUseCase.GetByIdAsync(id);
        if (result.IsFailure)
            return Fail(result.Error);

        return Ok(result.Value);
    }

    /// <summary>
    /// POST /api/apiitems
    /// Creates a new item with all 46 fields.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateItemRequest request)
    {
        if (!ModelState.IsValid)
            return Fail("Invalid request data.");

        var userId = Request.Headers["X-User-ID"].FirstOrDefault() ?? "API_USER";
        var result = await _createItemUseCase.ExecuteAsync(request, userId);

        if (result.IsFailure)
            return Fail(result.Error);

        return Ok(new { Id = result.Value.Id, Sku = result.Value.Sku }, "Item created successfully.");
    }

    /// <summary>
    /// PUT /api/apiitems/{id}
    /// Updates an existing item with all 46 fields.
    /// </summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateItemRequest request)
    {
        if (!ModelState.IsValid)
            return Fail("Invalid request data.");

        request.Id = id;
        var userId = Request.Headers["X-User-ID"].FirstOrDefault() ?? "API_USER";
        var result = await _updateItemUseCase.ExecuteAsync(request, userId);

        if (result.IsFailure)
            return Fail(result.Error);

        return Ok(result.Value, "Item updated successfully.");
    }

    /// <summary>
    /// DELETE /api/apiitems/{id}
    /// Soft-deletes (deactivates) an item.
    /// </summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = Request.Headers["X-User-ID"].FirstOrDefault() ?? "API_USER";
        var result = await _deleteItemUseCase.ExecuteAsync(id, userId);

        if (result.IsFailure)
            return Fail(result.Error);

        return Ok("Item deactivated successfully.");
    }

    /// <summary>
    /// POST /api/apiitems/upload-image
    /// Uploads and optimizes an item image to Cloudflare R2.
    /// </summary>
    [HttpPost("upload-image")]
    public async Task<IActionResult> UploadImage(
        IFormFile file,
        [FromServices] Wms.Application.Services.IImageOptimizer optimizer,
        [FromServices] Wms.Application.Services.IStorageService storageService)
    {
        if (file == null || file.Length == 0)
            return Fail("No file uploaded.");

        try
        {
            using var ms = new MemoryStream();
            await file.CopyToAsync(ms);
            var imageBytes = ms.ToArray();

            var optimizedBytes = await optimizer.CompressAsync(imageBytes);

            // Upload to Cloudflare R2
            string objectKey = $"items/{Guid.NewGuid()}-{file.FileName}";
            string publicUrl = await storageService.UploadFileAsync(objectKey, optimizedBytes, file.ContentType);

            return Ok(new ImageUploadApiResponse
            {
                OriginalSize = file.Length,
                OptimizedSize = optimizedBytes.Length,
                Status = "Optimized and Uploaded to R2",
                PublicUrl = publicUrl
            }, "Image processed and uploaded successfully.");
        }
        catch (Exception ex)
        {
            return Fail(ex.Message);
        }
    }

    /// <summary>
    /// POST /api/apiitems/bulk
    /// Creates multiple items from a CSV import.
    /// </summary>
    [HttpPost("bulk")]
    public async Task<IActionResult> BulkCreate([FromBody] BulkCreateItemsApiRequest request)
    {
        if (!ModelState.IsValid || request.Items == null || !request.Items.Any())
            return Fail("No items provided for bulk import.");

        var dtos = request.Items.Select(item => new CreateItemRequest
        {
            Sku = item.Sku,
            Name = item.Name,
            Description = item.Description ?? string.Empty,
            UnitOfMeasure = item.UnitOfMeasure ?? "EA",
            RequiresLot = item.RequiresLot,
            RequiresSerial = item.RequiresSerial,
            ImageUrl = item.ImageUrl,
            Category = item.Category ?? "Other",
            Condition = item.Condition ?? "New (Aftermarket)",
            UnitSellingPrice = item.UnitSellingPrice,
            ReorderPoint = item.ReorderPoint,
            BinLocation = item.BinLocation ?? "",
            CostPrice = item.CostPrice,
            Barcodes = item.Barcodes ?? new List<string>()
        }).ToList();

        var result = await _bulkCreateItemsUseCase.ExecuteAsync(dtos, "API_USER");

        if (result.IsFailure)
            return Fail(result.Error);

        return Ok(new BulkCreateItemsApiResponse
        {
            TotalProcessed = result.Value.TotalProcessed,
            TotalCreated = result.Value.TotalCreated,
            ErroredSkus = result.Value.ErroredSkus,
            Errors = result.Value.Errors
        }, $"{result.Value.TotalCreated} items created successfully.");
    }
}

// ── API-specific DTOs ──

public class BulkItemApiRequest
{
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? UnitOfMeasure { get; set; }
    public string? ImageUrl { get; set; }
    public bool RequiresLot { get; set; }
    public bool RequiresSerial { get; set; }
    public string? Category { get; set; }
    public string? Condition { get; set; }
    public decimal UnitSellingPrice { get; set; }
    public int ReorderPoint { get; set; }
    public string? BinLocation { get; set; }
    public decimal? CostPrice { get; set; }
    public List<string> Barcodes { get; set; } = new();
}

public class ImageUploadApiResponse
{
    public long OriginalSize { get; set; }
    public long OptimizedSize { get; set; }
    public string Status { get; set; } = string.Empty;
    public string PublicUrl { get; set; } = string.Empty;
}

public class BulkCreateItemsApiRequest
{
    public List<BulkItemApiRequest> Items { get; set; } = new();
}

public class BulkCreateItemsApiResponse
{
    public int TotalProcessed { get; set; }
    public int TotalCreated { get; set; }
    public List<string> ErroredSkus { get; set; } = new();
    public List<string> Errors { get; set; } = new();
}
