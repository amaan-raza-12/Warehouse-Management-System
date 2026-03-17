// Wms.Application.Tests/UseCases/Receiving/ReceiveItemsCommandHandlerTests.cs

using Microsoft.Extensions.Logging;
using Moq;
using FluentAssertions;
using Wms.Application.UseCases.Receiving;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Domain.Services;
using Wms.Domain.ValueObjects;
using Xunit;

namespace Wms.Application.Tests.UseCases.Receiving;

public class ReceiveItemsCommandHandlerTests
{
    private readonly Mock<IItemRepository> _mockItemRepository;
    private readonly Mock<ILocationRepository> _mockLocationRepository;
    private readonly Mock<ILotRepository> _mockLotRepository;
    private readonly Mock<ILogger<ReceiveItemsCommandHandler>> _mockLogger;
    private readonly Mock<IStockMovementService> _mockStockMovementService;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly ReceiveItemsCommandHandler _handler;

    public ReceiveItemsCommandHandlerTests()
    {
        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _mockItemRepository = new Mock<IItemRepository>();
        _mockLocationRepository = new Mock<ILocationRepository>();
        _mockLotRepository = new Mock<ILotRepository>();
        _mockStockMovementService = new Mock<IStockMovementService>();
        _mockLogger = new Mock<ILogger<ReceiveItemsCommandHandler>>();

        _mockUnitOfWork.Setup(x => x.Items).Returns(_mockItemRepository.Object);
        _mockUnitOfWork.Setup(x => x.Locations).Returns(_mockLocationRepository.Object);
        _mockUnitOfWork.Setup(x => x.Lots).Returns(_mockLotRepository.Object);

        _handler = new ReceiveItemsCommandHandler(_mockUnitOfWork.Object, _mockStockMovementService.Object, _mockLogger.Object);
    }

    [Fact]
    public async Task Handle_WithValidRequest_ReturnsSuccess()
    {
        // Arrange
        var command = new ReceiveItemsCommand(
            "WIDGET-001",
            "RECEIVE",
            10.0m,
            null,
            null,
            "PO-001",
            "Test receipt",
            "USER1"
        );

        var item = new Item("WIDGET-001", "Widget A", "EA");
        var location = new Location("RECEIVE", "Receiving Dock", 1);
        var movement = Movement.CreateReceipt(item.Id, location.Id, new Quantity(10.0m), "USER1",
            referenceNumber: command.ReferenceNumber, notes: command.Notes);

        _mockItemRepository.Setup(x => x.GetBySkuAsync(command.ItemSku, It.IsAny<CancellationToken>()))
            .ReturnsAsync(item);
        _mockLocationRepository.Setup(x => x.GetByCodeAsync(command.LocationCode, It.IsAny<CancellationToken>()))
            .ReturnsAsync(location);
        _mockStockMovementService.Setup(x => x.ReceiveAsync(
                It.IsAny<int>(), It.IsAny<int>(), It.IsAny<Quantity>(), It.IsAny<string>(),
                It.IsAny<int?>(), It.IsAny<string?>(), It.IsAny<string?>(), It.IsAny<string?>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(movement);

        // Act
        var result = await _handler.Handle(command, CancellationToken.None);

        // Assert
        result.IsSuccess.Should().BeTrue();
        result.Value.ItemSku.Should().Be("WIDGET-001");
        result.Value.LocationCode.Should().Be("RECEIVE");
        result.Value.Quantity.Should().Be(10.0m);

        _mockUnitOfWork.Verify(x => x.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
