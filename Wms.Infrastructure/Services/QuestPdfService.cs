using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using Wms.Application.Services;

namespace Wms.Infrastructure.Services;

public class QuestPdfService : IPdfService
{
    public QuestPdfService()
    {
        // Community license for development / small business use
        QuestPDF.Settings.License = LicenseType.Community;
    }

    public byte[] GenerateLocationLabel(string locationCode, string locationName, string warehouseCode)
    {
        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                // Thermal label size: 4" x 2" (288pt x 144pt)
                page.Size(288, 144, Unit.Point);
                page.Margin(12, Unit.Point);

                page.Content().Column(col =>
                {
                    col.Item().AlignCenter().Text(warehouseCode)
                        .FontSize(10).FontColor(Colors.Grey.Medium);

                    col.Item().PaddingTop(4).AlignCenter().Text(locationCode)
                        .FontSize(28).Bold().LetterSpacing(0.05f);

                    col.Item().PaddingTop(2).AlignCenter().Text(locationName)
                        .FontSize(12).FontColor(Colors.Grey.Darken1);

                    col.Item().PaddingTop(8).LineHorizontal(1).LineColor(Colors.Grey.Lighten2);

                    col.Item().PaddingTop(4).AlignCenter().Text("WMS Label")
                        .FontSize(8).FontColor(Colors.Grey.Lighten1).Italic();
                });
            });
        });

        return document.GeneratePdf();
    }

    public byte[] GenerateItemLabel(string sku, string itemName, string uom)
    {
        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(288, 144, Unit.Point);
                page.Margin(12, Unit.Point);

                page.Content().Column(col =>
                {
                    col.Item().AlignCenter().Text("ITEM")
                        .FontSize(9).FontColor(Colors.Grey.Medium).Bold();

                    col.Item().PaddingTop(4).AlignCenter().Text(sku)
                        .FontSize(26).Bold().LetterSpacing(0.05f);

                    col.Item().PaddingTop(2).AlignCenter().Text(itemName)
                        .FontSize(12).FontColor(Colors.Grey.Darken1);

                    col.Item().PaddingTop(6).LineHorizontal(1).LineColor(Colors.Grey.Lighten2);

                    col.Item().PaddingTop(4).AlignCenter().Text($"UoM: {uom}")
                        .FontSize(10).FontColor(Colors.Grey.Darken2);
                });
            });
        });

        return document.GeneratePdf();
    }

    public byte[] GeneratePickingList(string orderNumber, IEnumerable<PickingListLine> lines)
    {
        var linesList = lines.ToList();

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(30, Unit.Point);

                page.Header().Column(col =>
                {
                    col.Item().Text($"Picking List — {orderNumber}")
                        .FontSize(18).Bold();
                    
                    var estZone = TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time");
                    var estTime = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, estZone);
                    var zoneAbbr = estZone.IsDaylightSavingTime(estTime) ? "EDT" : "EST";
                    
                    col.Item().PaddingTop(2).Text($"Generated: {estTime:yyyy-MM-dd HH:mm} {zoneAbbr}")
                        .FontSize(9).FontColor(Colors.Grey.Medium);
                    col.Item().PaddingTop(8).LineHorizontal(1).LineColor(Colors.Grey.Lighten2);
                });

                page.Content().PaddingTop(12).Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        columns.ConstantColumn(40);   // #
                        columns.RelativeColumn(2);     // SKU
                        columns.RelativeColumn(3);     // Item Name
                        columns.RelativeColumn(1.5f);  // Location
                        columns.ConstantColumn(60);    // Qty
                        columns.ConstantColumn(60);    // Picked ☑
                    });

                    // Header row
                    table.Header(header =>
                    {
                        header.Cell().Padding(4).Text("#").Bold().FontSize(9);
                        header.Cell().Padding(4).Text("SKU").Bold().FontSize(9);
                        header.Cell().Padding(4).Text("Item").Bold().FontSize(9);
                        header.Cell().Padding(4).Text("Location").Bold().FontSize(9);
                        header.Cell().Padding(4).AlignRight().Text("Qty").Bold().FontSize(9);
                        header.Cell().Padding(4).AlignCenter().Text("Picked").Bold().FontSize(9);
                    });

                    for (var i = 0; i < linesList.Count; i++)
                    {
                        var line = linesList[i];
                        var bgColor = i % 2 == 0 ? Colors.White : Colors.Grey.Lighten4;

                        table.Cell().Background(bgColor).Padding(4).Text((i + 1).ToString()).FontSize(9);
                        table.Cell().Background(bgColor).Padding(4).Text(line.ItemSku).FontSize(9);
                        table.Cell().Background(bgColor).Padding(4).Text(line.ItemName).FontSize(9);
                        table.Cell().Background(bgColor).Padding(4).Text(line.LocationCode).FontSize(9);
                        table.Cell().Background(bgColor).Padding(4).AlignRight().Text(line.Quantity.ToString()).FontSize(9).Bold();
                        table.Cell().Background(bgColor).Padding(4).AlignCenter().Text("☐").FontSize(14);
                    }
                });

                page.Footer().AlignCenter().Text(text =>
                {
                    text.Span("Page ").FontSize(8);
                    text.CurrentPageNumber().FontSize(8);
                    text.Span(" of ").FontSize(8);
                    text.TotalPages().FontSize(8);
                });
            });
        });

        return document.GeneratePdf();
    }
}
