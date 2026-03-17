using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Processing;
using Wms.Application.Services;

namespace Wms.Infrastructure.Services;

public class ImageOptimizer : IImageOptimizer
{
    /// <summary>
    /// Compresses the given image to fit within the maxBytes limit.
    /// Uses iterative JPEG quality reduction and optional downscaling.
    /// Async implementation offloads CPU-bound work to the background to avoid thread starvation.
    /// </summary>
    public async Task<byte[]> CompressAsync(byte[] imageBytes, int maxBytes = 1_048_576)
    {
        if (imageBytes.Length <= maxBytes)
            return imageBytes;

        // Security Patch: Prevent "Memory Bomb" DoS attacks
        // Identify reads only the header metadata without allocating full pixel buffers
        var info = Image.Identify(imageBytes);
        if (info.Width > 10000 || info.Height > 10000)
        {
            throw new InvalidOperationException("Image dimensions exceed safety limits (10000x10000). Rejected to prevent memory exhaustion.");
        }

        // Run the CPU-heavy image processing on a background thread
        // to prevent Native AOT request-thread pool starvation.
        return await Task.Run(() =>
        {
            using var image = Image.Load(imageBytes);

        // Phase 1: Downscale if the image is very large (> 2000px on longest side)
        const int maxDimension = 2000;
        if (image.Width > maxDimension || image.Height > maxDimension)
        {
            image.Mutate(ctx => ctx.Resize(new ResizeOptions
            {
                Size = new Size(maxDimension, maxDimension),
                Mode = ResizeMode.Max
            }));
        }

        // Phase 2: Iterative quality reduction
        int quality = 85;
        byte[] result;

        do
        {
            using var ms = new MemoryStream();
            var encoder = new JpegEncoder { Quality = quality };
            image.Save(ms, encoder);
            result = ms.ToArray();

            if (result.Length <= maxBytes)
                return result;

            quality -= 5;
        }
        while (quality >= 10);

        // Phase 3: If still too large, aggressively downscale
        image.Mutate(ctx => ctx.Resize(new ResizeOptions
        {
            Size = new Size(1200, 1200),
            Mode = ResizeMode.Max
        }));

        using var finalMs = new MemoryStream();
        image.Save(finalMs, new JpegEncoder { Quality = 50 });
        return finalMs.ToArray();
        });
    }
}
