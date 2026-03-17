using System.IO;

namespace Wms.Application.Services;

public interface IStorageService
{
    /// <summary>
    /// Uploads a file to the storage bucket and returns the public URL.
    /// </summary>
    Task<string> UploadFileAsync(string objectKey, byte[] fileData, string contentType);

    /// <summary>
    /// Deletes a file from the storage bucket.
    /// </summary>
    Task<bool> DeleteFileAsync(string objectKey);
}
