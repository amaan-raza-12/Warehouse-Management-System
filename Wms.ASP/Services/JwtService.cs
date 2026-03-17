using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace Wms.ASP.Services;

public interface IJwtService
{
    string GenerateClientToken(int customerId, string email, Guid tenantId, string tier);
    ClaimsPrincipal? ValidateClientToken(string token);
}

public class JwtService : IJwtService
{
    private readonly string _secret;
    private readonly string _issuer;
    private readonly int _expiryHours;

    public JwtService(IConfiguration configuration)
    {
        _secret = configuration["ClientJwt:Secret"] ?? "WmsClientPortalDefaultSecret256BitKey!!";
        _issuer = configuration["ClientJwt:Issuer"] ?? "wms-pro";
        _expiryHours = int.TryParse(configuration["ClientJwt:ExpiryHours"], out var h) ? h : 24;
    }

    public string GenerateClientToken(int customerId, string email, Guid tenantId, string tier)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim("customerId", customerId.ToString()),
            new Claim(ClaimTypes.Email, email),
            new Claim("tenantId", tenantId.ToString()),
            new Claim("tier", tier),
            new Claim("portalType", "client")
        };

        var token = new JwtSecurityToken(
            issuer: _issuer,
            audience: _issuer,
            claims: claims,
            expires: DateTime.UtcNow.AddHours(_expiryHours),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public ClaimsPrincipal? ValidateClientToken(string token)
    {
        try
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_secret));
            var handler = new JwtSecurityTokenHandler();

            var principal = handler.ValidateToken(token, new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = _issuer,
                ValidateAudience = true,
                ValidAudience = _issuer,
                ValidateLifetime = true,
                IssuerSigningKey = key,
                ClockSkew = TimeSpan.FromMinutes(2)
            }, out _);

            return principal;
        }
        catch
        {
            return null;
        }
    }
}
