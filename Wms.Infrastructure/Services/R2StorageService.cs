using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Wms.Application.Services;

namespace Wms.Infrastructure.Services;

public class R2StorageService : IStorageService
{
    private readonly AmazonS3Client _s3Client;
    private readonly string _bucketName;
    private readonly string _publicDomain;
    private readonly ILogger<R2StorageService> _logger;

    public R2StorageService(IConfiguration configuration, ILogger<R2StorageService> logger)
    {
        _logger = logger;
        
        var accessKeyId = configuration["R2:AccessKeyId"] ?? "placeholder_access_key";
        var secretAccessKey = configuration["R2:SecretAccessKey"] ?? "placeholder_secret_key";
        var endpointUrl = configuration["R2:EndpointUrl"] ?? "https://<accountid>.r2.cloudflarestorage.com";
        _bucketName = configuration["R2:BucketName"] ?? "wms-assets";
        _publicDomain = configuration["R2:PublicDomain"] ?? "https://pub-<id>.r2.dev";

        var config = new AmazonS3Config
        {
            ServiceURL = endpointUrl,
            ForcePathStyle = true // R2 requires path style requests
        };

        _s3Client = new AmazonS3Client(accessKeyId, secretAccessKey, config);
    }

    public async Task<string> UploadFileAsync(string objectKey, byte[] fileData, string contentType)
    {
        try
        {
            using var ms = new MemoryStream(fileData);
            
            var request = new PutObjectRequest
            {
                BucketName = _bucketName,
                Key = objectKey,
                InputStream = ms,
                ContentType = contentType,
                DisablePayloadSigning = true // Recommended for R2 performance
            };

            await _s3Client.PutObjectAsync(request);

            // Return the public URL
            return $"{_publicDomain}/{objectKey}";
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error uploading to R2: {ObjectKey}", objectKey);
            throw;
        }
    }

    public async Task<bool> DeleteFileAsync(string objectKey)
    {
        try
        {
            var request = new DeleteObjectRequest
            {
                BucketName = _bucketName,
                Key = objectKey
            };

            var response = await _s3Client.DeleteObjectAsync(request);
            return response.HttpStatusCode == System.Net.HttpStatusCode.NoContent || 
                   response.HttpStatusCode == System.Net.HttpStatusCode.OK;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting from R2: {ObjectKey}", objectKey);
            return false;
        }
    }
}
