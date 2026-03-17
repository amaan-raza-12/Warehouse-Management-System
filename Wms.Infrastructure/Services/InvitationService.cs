using Microsoft.EntityFrameworkCore;
using Wms.Application.Common.Interfaces;
using Wms.Domain.Entities;
using Wms.Infrastructure.Data;

namespace Wms.Infrastructure.Services;

public class InvitationService : IInvitationService
{
    private readonly WmsDbContext _context;
    private readonly ITenantProvider _tenantProvider;

    public InvitationService(WmsDbContext context, ITenantProvider tenantProvider)
    {
        _context = context;
        _tenantProvider = tenantProvider;
    }

    public async Task<Invitation> CreateInvitationAsync(string staffName, string email, string roleSettingsJson, CancellationToken cancellationToken = default)
    {
        var existing = await _context.Invitations
            .FirstOrDefaultAsync(i => i.Email == email && i.Status == InvitationStatus.Pending, cancellationToken);
            
        if (existing != null)
        {
            throw new InvalidOperationException("A pending invitation already exists for this email.");
        }

        var invitation = new Invitation(staffName, email, roleSettingsJson);
        
        // TenantId is automatically handled by WmsDbContext.SaveChangesAsync() via ITenantProvider
        await _context.Invitations.AddAsync(invitation, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
        
        // Note: Real Email sending logic goes here (e.g. SMTP/SendGrid)
        
        return invitation;
    }

    public async Task<Invitation?> GetPendingInvitationAsync(string email, CancellationToken cancellationToken = default)
    {
        return await _context.Invitations
            .FirstOrDefaultAsync(i => i.Email == email && i.Status == InvitationStatus.Pending, cancellationToken);
    }

    public async Task MarkInvitationAcceptedAsync(Guid invitationId, CancellationToken cancellationToken = default)
    {
        var invitation = await _context.Invitations.FindAsync(new object[] { invitationId }, cancellationToken);
        if (invitation == null)
            throw new KeyNotFoundException("Invitation not found.");
            
        invitation.MarkAccepted();
        await _context.SaveChangesAsync(cancellationToken);
    }
}
