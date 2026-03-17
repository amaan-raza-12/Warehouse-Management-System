using System.Text.Json.Serialization;
using System.Collections.Generic;
using Wms.ASP.Controllers.Api;
using Wms.ASP.Middleware;
using Wms.Application.DTOs;

namespace Wms.ASP;

[JsonSerializable(typeof(ApiResponse<IEnumerable<ItemDto>>))]
[JsonSerializable(typeof(ApiResponse<ItemDto>))]
[JsonSerializable(typeof(ApiResponse<ImageUploadApiResponse>))]
[JsonSerializable(typeof(ApiResponse<BulkCreateItemsApiResponse>))]
[JsonSerializable(typeof(ApiResponse<ApiReceiveItemModel>))]
[JsonSerializable(typeof(ApiResponse<ApiPutawayModel>))]
[JsonSerializable(typeof(ApiResponse<SuccessResponse>))]
[JsonSerializable(typeof(ApiResponse<OrderResponse>))]
[JsonSerializable(typeof(ApiResponse<UserResponse>))]
[JsonSerializable(typeof(ApiResponse<ApiUserDto>))]
[JsonSerializable(typeof(ApiResponse<IEnumerable<ApiUserDto>>))]
[JsonSerializable(typeof(ApiResponse<SettingResponse>))]
[JsonSerializable(typeof(ApiResponse<InvitationResponse>))]
[JsonSerializable(typeof(ErrorResponse))]
[JsonSerializable(typeof(ApiResponse<IEnumerable<ApiInvitationDto>>))]
[JsonSerializable(typeof(ApiResponse<ApiInvitationDto>))]
[JsonSerializable(typeof(RoleSettingsDto))]
[JsonSerializable(typeof(ApiResponse<DashboardAnalyticsDto>))]
[JsonSerializable(typeof(List<Wms.Application.UseCases.Receiving.ReceiveBatchItemDto>))]
[JsonSerializable(typeof(ApiResponse<List<Wms.Application.DTOs.ReceiptResultDto>>))]
[JsonSerializable(typeof(ApiResponse<IEnumerable<Wms.ASP.Controllers.Api.OrderDto>>))]
[JsonSerializable(typeof(ApiResponse<Wms.Application.UseCases.Orders.OrderPickListDto>))]
[JsonSerializable(typeof(Wms.Application.UseCases.Picking.ConfirmOrderRequestDto))]
[JsonSerializable(typeof(List<string>))]
[JsonSerializable(typeof(ApiResponse<List<string>>))]
public partial class AppJsonSerializerContext : JsonSerializerContext
{
}
