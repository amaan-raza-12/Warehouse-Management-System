using System.Diagnostics;

namespace Wms.ASP.Health;

/// <summary>
/// Logs cold-start time and memory footprint on application startup.
/// Useful for quantifying Native AOT performance gains.
/// </summary>
public class StartupProbe
{
    private readonly ILogger<StartupProbe> _logger;
    private readonly Stopwatch _stopwatch;

    public StartupProbe(ILogger<StartupProbe> logger)
    {
        _logger = logger;
    }

    public void LogStartupMetrics(long elapsedMilliseconds)
    {
        var process = Process.GetCurrentProcess();
        var workingSetMB = process.WorkingSet64 / 1024.0 / 1024.0;
        var gcTotalMemMB = GC.GetTotalMemory(false) / 1024.0 / 1024.0;

        _logger.LogInformation("═══════════════════════════════════════════");
        _logger.LogInformation("  WMS Startup Performance Report");
        _logger.LogInformation("═══════════════════════════════════════════");
        _logger.LogInformation("  Cold Start Time:    {Time} ms", elapsedMilliseconds);
        _logger.LogInformation("  Working Set Memory: {Memory:F1} MB", workingSetMB);
        _logger.LogInformation("  GC Managed Memory:  {Memory:F1} MB", gcTotalMemMB);
        _logger.LogInformation("  GC Gen0 Collections: {Count}", GC.CollectionCount(0));
        _logger.LogInformation("  GC Gen1 Collections: {Count}", GC.CollectionCount(1));
        _logger.LogInformation("  GC Gen2 Collections: {Count}", GC.CollectionCount(2));
        _logger.LogInformation("  Thread Count:       {Count}", process.Threads.Count);
        _logger.LogInformation("  Runtime:            {Runtime}", System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription);
        _logger.LogInformation("═══════════════════════════════════════════");
    }
}
