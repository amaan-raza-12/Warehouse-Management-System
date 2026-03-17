// Wms.Domain/Common/Entity.cs

namespace Wms.Domain.Common;

public abstract class Entity
{
    public int Id { get; protected set; }
    public Guid TenantId { get; set; }
    public DateTime CreatedAt { get; protected set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; protected set; }
    public uint Version { get; protected set; }

    protected void SetUpdatedAt()
    {
        UpdatedAt = DateTime.UtcNow;
    }

    public override bool Equals(object? obj)
    {
        if (obj is not Entity other) return false;
        if (ReferenceEquals(this, other)) return true;
        if (GetType() != other.GetType()) return false;
        return Id == other.Id && Id != 0;
    }

    public override int GetHashCode()
    {
        return Id.GetHashCode();
    }
}