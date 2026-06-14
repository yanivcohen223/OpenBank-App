package com.banking.service;

import com.banking.model.Transaction;
import com.banking.model.User;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Renders a user's transactions into a monthly bank statement PDF using iText.
 */
@Service
public class PdfGenerationService {

    public byte[] generateMonthlyStatement(User user, List<Transaction> transactions) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            PdfWriter writer = new PdfWriter(out);
            PdfDocument pdf = new PdfDocument(writer);
            Document document = new Document(pdf);

            // Header
            document.add(new Paragraph("Monthly Bank Statement")
                    .setBold()
                    .setFontSize(20)
                    .setTextAlignment(TextAlignment.CENTER)
                    .setFontColor(ColorConstants.BLUE));

            document.add(new Paragraph("Client: " + user.getFullName()));
            document.add(new Paragraph(
                    "Generated Date: " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"))));
            document.add(new Paragraph("\n"));

            // Table
            float[] columnWidths = { 2, 2, 4, 3, 2 };
            Table table = new Table(UnitValue.createPercentArray(columnWidths));
            table.setWidth(UnitValue.createPercentValue(100));

            // Table Header
            table.addHeaderCell(
                    new Cell().add(new Paragraph("Date").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(
                    new Cell().add(new Paragraph("Type").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(new Cell().add(new Paragraph("Category").setBold())
                    .setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(
                    new Cell().add(new Paragraph("Amount").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(
                    new Cell().add(new Paragraph("Currency").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));

            // Rows
            for (Transaction t : transactions) {
                table.addCell(t.getTimestamp().format(DateTimeFormatter.ofPattern("yyyy-MM-dd")));
                table.addCell(t.getType().toString());
                table.addCell(t.getCategory() != null ? t.getCategory() : "");
                table.addCell(String.format("%.2f", t.getAmount()));
                table.addCell("USD");
            }

            document.add(table);

            // Summary
            document.add(new Paragraph("\n"));
            document.add(new Paragraph("Total Transactions: " + transactions.size()).setBold());

            document.close();
        } catch (Exception e) {
            throw new RuntimeException("Error generating PDF", e);
        }
        return out.toByteArray();
    }
}
