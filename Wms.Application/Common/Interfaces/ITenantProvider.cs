namespace Wms.Application.Common.Interfaces;

public interface ITenantProvider
{
    Guid GetTenantId();
}
