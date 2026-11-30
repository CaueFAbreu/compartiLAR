# Abre o DOCX no Word, atualiza o sumário e a numeração de figuras e quadros, salva e exporta o PDF.
# Uso: powershell -ExecutionPolicy Bypass -File gerar-pdf.ps1 <caminho-do-docx>
param([Parameter(Mandatory = $true)][string]$Docx)

$Docx = (Resolve-Path $Docx).Path
$Pdf = [System.IO.Path]::ChangeExtension($Docx, '.pdf')
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open($Docx)
  # Duas passagens: a primeira numera figuras e quadros; a segunda acerta as páginas do sumário.
  for ($i = 0; $i -lt 2; $i++) {
    $doc.Fields.Update() | Out-Null
    foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
  }
  $doc.Save()
  $doc.ExportAsFixedFormat($Pdf, 17)  # 17 = wdExportFormatPDF
  $paginas = $doc.ComputeStatistics(2) # 2 = wdStatisticPages
  $doc.Close([ref]0)
  Write-Output "PDF gerado: $Pdf ($paginas páginas)"
}
finally {
  $word.Quit()
  [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}
