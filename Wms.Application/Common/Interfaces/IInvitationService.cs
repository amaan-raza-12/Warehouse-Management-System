namespace Wms.Application.Common.Interfaces;

using Wms.Domain.Entities;

public interface IInvitationService
{
    Task<Invitation> CreateInvitationAsync(string staffName, string email, string roleSettingsJson, CancellationToken cancellationToken = default);
    Task<Invitation?> GetPendingInvitationAsync(string email, CancellationToken cancellationToken = default);
    Task MarkInvitationAcceptedAsync(Guid invitationId, CancellationToken cancellationToken = default);
}
