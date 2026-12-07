<?php

namespace App\Services;

use App\Models\User;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;
use ZipArchive;

class AnalyticsExportService
{
    /**
     * Build an advanced analytics export response (CSV with UTF-8 BOM or multi-sheet XLSX).
     *
     * @param  string  $module  crm|finance|workshop|spare_parts
     * @param  string  $format  csv|xlsx
     * @param  array<int, string>  $selectedSections
     * @param  array<string, array{label: string, columns: array<int, string>, rows: array<int, array<int|string, mixed>>}>  $availableSections
     * @param  array<string, mixed>  $filters
     */
    public function export(
        string $module,
        string $format,
        array $selectedSections,
        array $availableSections,
        array $filters,
        ?User $user
    ): StreamedResponse|BinaryFileResponse {
        $sectionKeys = empty($selectedSections)
            ? array_keys($availableSections)
            : array_values(array_intersect($selectedSections, array_keys($availableSections)));

        if (empty($sectionKeys)) {
            $sectionKeys = array_keys($availableSections);
        }

        $meta = [
            'module' => strtoupper($module) . '_ANALYTICS',
            'exported_at' => now()->toIso8601String(),
            'exported_by' => $user ? "{$user->name} ({$user->role})" : 'System',
            'filters' => $filters,
            'included_sections' => $sectionKeys,
        ];

        $timestamp = now()->format('Ymd_His');
        $filename = "{$module}_analytics_advanced_{$timestamp}.{$format}";

        if ($format === 'xlsx') {
            $tempPath = $this->buildXlsxFile($meta, $sectionKeys, $availableSections);

            return response()->download($tempPath, $filename, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Cache-Control' => 'no-store, no-cache',
            ])->deleteFileAfterSend(true);
        }

        return response()->streamDownload(function () use ($meta, $sectionKeys, $availableSections) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // UTF-8 BOM for Excel compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            // Metadata Header
            fputcsv($handle, ['=== ADVANCED ANALYTICS EXPORT ===']);
            fputcsv($handle, ['Module', $meta['module']]);
            fputcsv($handle, ['Exported At', $meta['exported_at']]);
            fputcsv($handle, ['Exported By', $meta['exported_by']]);
            fputcsv($handle, ['Filters', json_encode($meta['filters'], JSON_UNESCAPED_UNICODE)]);
            fputcsv($handle, ['Included Sections', implode(', ', $meta['included_sections'])]);
            fputcsv($handle, []);

            // Sections
            foreach ($sectionKeys as $key) {
                $section = $availableSections[$key];
                fputcsv($handle, ["--- {$section['label']} ---"]);
                if (!empty($section['columns'])) {
                    fputcsv($handle, $section['columns']);
                }
                if (empty($section['rows'])) {
                    fputcsv($handle, ['(No data available)']);
                } else {
                    foreach ($section['rows'] as $row) {
                        fputcsv($handle, array_map(
                            fn ($val) => is_scalar($val) || $val === null ? $val : json_encode($val, JSON_UNESCAPED_UNICODE),
                            $row
                        ));
                    }
                }
                fputcsv($handle, []);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store, no-cache',
        ]);
    }

    /**
     * Generate a multi-sheet OpenXML (.xlsx) workbook using ZipArchive.
     *
     * @param  array<string, mixed>  $meta
     * @param  array<int, string>  $sectionKeys
     * @param  array<string, array{label: string, columns: array<int, string>, rows: array<int, array<int|string, mixed>>}>  $availableSections
     */
    private function buildXlsxFile(array $meta, array $sectionKeys, array $availableSections): string
    {
        $tempPath = tempnam(sys_get_temp_dir(), 'xlsx_') . '.xlsx';
        $zip = new ZipArchive();
        $zip->open($tempPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);

        $sheets = [
            [
                'name' => 'Metadata',
                'rows' => [
                    ['Field', 'Value'],
                    ['Module', $meta['module']],
                    ['Exported At', $meta['exported_at']],
                    ['Exported By', $meta['exported_by']],
                    ['Filters', json_encode($meta['filters'], JSON_UNESCAPED_UNICODE)],
                    ['Included Sections', implode(', ', $meta['included_sections'])],
                ],
            ],
        ];

        foreach ($sectionKeys as $key) {
            $section = $availableSections[$key];
            $sheetRows = [];
            if (!empty($section['columns'])) {
                $sheetRows[] = $section['columns'];
            }
            if (empty($section['rows'])) {
                $sheetRows[] = ['(No data available)'];
            } else {
                foreach ($section['rows'] as $row) {
                    $sheetRows[] = array_map(
                        fn ($val) => is_scalar($val) || $val === null ? $val : json_encode($val, JSON_UNESCAPED_UNICODE),
                        $row
                    );
                }
            }

            // Excel sheet names max 31 chars, no []:*?/\
            $cleanName = preg_replace('/[\\[\\]:*?\\/\\\\]/', '', $section['label']) ?: $key;
            $sheets[] = [
                'name' => mb_substr($cleanName, 0, 31),
                'rows' => $sheetRows,
            ];
        }

        // [Content_Types].xml
        $contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            . '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            . '<Default Extension="xml" ContentType="application/xml"/>'
            . '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>';
        foreach ($sheets as $idx => $sheet) {
            $sheetNum = $idx + 1;
            $contentTypes .= "<Override PartName=\"/xl/worksheets/sheet{$sheetNum}.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>";
        }
        $contentTypes .= '</Types>';
        $zip->addFromString('[Content_Types].xml', $contentTypes);

        // _rels/.rels
        $zip->addFromString(
            '_rels/.rels',
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            . '</Relationships>'
        );

        // xl/workbook.xml & xl/_rels/workbook.xml.rels
        $workbookXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
            . 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            . '<sheets>';
        $workbookRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';

        foreach ($sheets as $idx => $sheet) {
            $sheetNum = $idx + 1;
            $escapedName = htmlspecialchars($sheet['name'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $workbookXml .= "<sheet name=\"{$escapedName}\" sheetId=\"{$sheetNum}\" r:id=\"rId{$sheetNum}\"/>";
            $workbookRels .= "<Relationship Id=\"rId{$sheetNum}\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet{$sheetNum}.xml\"/>";

            $zip->addFromString("xl/worksheets/sheet{$sheetNum}.xml", $this->buildWorksheetXml($sheet['rows']));
        }

        $workbookXml .= '</sheets></workbook>';
        $workbookRels .= '</Relationships>';

        $zip->addFromString('xl/workbook.xml', $workbookXml);
        $zip->addFromString('xl/_rels/workbook.xml.rels', $workbookRels);
        $zip->close();

        return $tempPath;
    }

    /**
     * @param  array<int, array<int|string, mixed>>  $rows
     */
    private function buildWorksheetXml(array $rows): string
    {
        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            . '<sheetData>';

        foreach ($rows as $rowIndex => $row) {
            $r = $rowIndex + 1;
            $xml .= "<row r=\"{$r}\">";
            foreach (array_values($row) as $colIndex => $value) {
                $colRef = $this->columnLetter($colIndex) . $r;
                if (is_int($value) || is_float($value)) {
                    $xml .= "<c r=\"{$colRef}\"><v>{$value}</v></c>";
                } else {
                    $str = htmlspecialchars((string) ($value ?? ''), ENT_XML1 | ENT_QUOTES, 'UTF-8');
                    $xml .= "<c r=\"{$colRef}\" t=\"inlineStr\"><is><t>{$str}</t></is></c>";
                }
            }
            $xml .= '</row>';
        }

        $xml .= '</sheetData></worksheet>';

        return $xml;
    }

    private function columnLetter(int $index): string
    {
        $letter = '';
        while ($index >= 0) {
            $letter = chr(65 + ($index % 26)) . $letter;
            $index = intdiv($index, 26) - 1;
        }

        return $letter;
    }
}
