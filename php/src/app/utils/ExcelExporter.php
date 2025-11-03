<?php

class ExcelExporter
{
    private ZipArchive $zip;
    private string $tempFile;
    private array $sheets = [];

    public function __construct()
    {
        $this->tempFile = tempnam(sys_get_temp_dir(), 'xlsx_');
        $this->zip = new ZipArchive();
        if ($this->zip->open($this->tempFile, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new Exception('Cannot create Excel file');
        }
    }

    public function addSheet(string $name, array $data): void
    {
        $this->sheets[] = ['name' => $name, 'data' => $data];
    }

    public function generate(): void
    {
        $this->addContentTypes();
        $this->addRels();
        $this->addDocPropsApp();
        $this->addDocPropsCore();
        $this->addWorkbook();
        $this->addWorkbookRels();
        $this->addStyles();

        foreach ($this->sheets as $index => $sheet) {
            $this->addWorksheet($index + 1, $sheet['data']);
        }

        $this->zip->close();
    }

    public function download(string $filename): void
    {
        header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Content-Length: ' . filesize($this->tempFile));
        header('Pragma: no-cache');
        header('Expires: 0');
        readfile($this->tempFile);
        unlink($this->tempFile);
    }

    private function addContentTypes(): void
    {
        $sheetsXml = '';
        foreach ($this->sheets as $index => $sheet) {
            $sheetNum = $index + 1;
            $sheetsXml .= '<Override PartName="/xl/worksheets/sheet' . $sheetNum . '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
        }

        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
' . $sheetsXml . '
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>';

        $this->zip->addFromString('[Content_Types].xml', $xml);
    }

    private function addRels(): void
    {
        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>';

        $this->zip->addEmptyDir('_rels');
        $this->zip->addFromString('_rels/.rels', $xml);
    }

    private function addDocPropsApp(): void
    {
        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
<Application>Nimonspedia</Application>
</Properties>';

        $this->zip->addEmptyDir('docProps');
        $this->zip->addFromString('docProps/app.xml', $xml);
    }

    private function addDocPropsCore(): void
    {
        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:creator>Nimonspedia</dc:creator>
<dcterms:created xsi:type="dcterms:W3CDTF">' . date('Y-m-d\TH:i:s\Z') . '</dcterms:created>
</cp:coreProperties>';

        $this->zip->addFromString('docProps/core.xml', $xml);
    }

    private function addWorkbook(): void
    {
        $sheetsXml = '';
        foreach ($this->sheets as $index => $sheet) {
            $sheetNum = $index + 1;
            $sheetsXml .= '<sheet name="' . $this->escapeXml($sheet['name']) . '" sheetId="' . $sheetNum . '" r:id="rId' . $sheetNum . '"/>';
        }

        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>' . $sheetsXml . '</sheets>
</workbook>';

        $this->zip->addEmptyDir('xl');
        $this->zip->addFromString('xl/workbook.xml', $xml);
    }

    private function addWorkbookRels(): void
    {
        $relsXml = '';
        foreach ($this->sheets as $index => $sheet) {
            $sheetNum = $index + 1;
            $relsXml .= '<Relationship Id="rId' . $sheetNum . '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' . $sheetNum . '.xml"/>';
        }
        $relsXml .= '<Relationship Id="rId' . (count($this->sheets) + 1) . '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';

        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
' . $relsXml . '
</Relationships>';

        $this->zip->addEmptyDir('xl/_rels');
        $this->zip->addFromString('xl/_rels/workbook.xml.rels', $xml);
    }

    private function addStyles(): void
    {
        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1">
<numFmt numFmtId="164" formatCode="#,##0.00"/>
</numFmts>
<fonts count="4">
<font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="FF000000"/><name val="Calibri"/></font>
</fonts>
<fills count="6">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF2CB34B"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE8F5E9"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF3F4F6"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
</fills>
<borders count="1">
<border><left/><right/><top/><bottom/><diagonal/></border>
</borders>
<cellXfs count="8">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="1" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="0" fillId="5" borderId="0" xfId="0" applyFill="1"/>
<xf numFmtId="0" fontId="3" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
</cellXfs>
</styleSheet>';

        $this->zip->addFromString('xl/styles.xml', $xml);
    }

    private function addWorksheet(int $sheetNum, array $data): void
    {
        $rows = '';
        $isPerformanceSheet = ($sheetNum === 1);

        foreach ($data as $rowIndex => $row) {
            $rowNum = $rowIndex + 1;
            $cells = '';
            foreach ($row as $colIndex => $value) {
                $cellRef = $this->getCellReference($colIndex, $rowNum);
                $styleId = $this->getStyleId($rowIndex, $colIndex, $value, $isPerformanceSheet);

                if (is_numeric($value) && $rowIndex > 0) {
                    $cells .= '<c r="' . $cellRef . '" s="' . $styleId . '"><v>' . $value . '</v></c>';
                } else {
                    $cells .= '<c r="' . $cellRef . '" t="inlineStr" s="' . $styleId . '"><is><t>' . $this->escapeXml($value) . '</t></is></c>';
                }
            }
            $rows .= '<row r="' . $rowNum . '">' . $cells . '</row>';
        }

        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetData>' . $rows . '</sheetData>
</worksheet>';

        $this->zip->addEmptyDir('xl/worksheets');
        $this->zip->addFromString('xl/worksheets/sheet' . $sheetNum . '.xml', $xml);
    }

    private function getStyleId(int $rowIndex, int $colIndex, $value, bool $isPerformanceSheet): string
    {
        if (!$isPerformanceSheet) {
            return ($rowIndex === 0) ? '7' : '0';
        }

        if ($rowIndex === 0 && $value === 'STORE PERFORMANCE SUMMARY') {
            return '4';
        }

        if ($rowIndex === 6 && $value === 'ORDER SUMMARY') {
            return '4';
        }

        if ($rowIndex === 7 && $colIndex <= 2) {
            return '7';
        }

        if ($rowIndex >= 8 && $rowIndex <= 12 && $colIndex === 0) {
            return '6';
        }

        return ($rowIndex === 0) ? '1' : '0';
    }

    private function getCellReference(int $col, int $row): string
    {
        $letter = '';
        while ($col >= 0) {
            $letter = chr(65 + ($col % 26)) . $letter;
            $col = intval($col / 26) - 1;
        }
        return $letter . $row;
    }

    private function escapeXml(string $text): string
    {
        return htmlspecialchars($text, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }
}
