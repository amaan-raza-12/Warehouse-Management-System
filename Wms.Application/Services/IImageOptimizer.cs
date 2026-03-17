namespace Wms.Application.Services;

/// <summary>
/// Compresses images to a target maximum file size.
/// </summary>
public interface IImageOptimizer
{
    /// <summary>
    /// Compresses the given image bytes to be at or below the specified maxBytes.
    /// Returns the compressed image as JPEG bytes.
    /// </summary>
    Task<byte[]> CompressAsync(byte[] imageBytes, int maxBytes = 1_048_576); // 1 MB default
}
