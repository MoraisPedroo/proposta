param([string]$Exe, [string]$Dados, [string]$Saida, [string]$Ffmpeg, [string]$Lote)
# Grava o Credencial Studio de demonstracao na segunda tela enquanto a automacao percorre as telas.
# Nunca aciona "Enviar para impressao" nem "Escolher impressora": a conferencia fecha pelo botao "Fechar".
# Somente ASCII neste arquivo (o Windows PowerShell 5.1 le .ps1 sem BOM como ANSI).
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms
Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
public static class W {
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int hh, uint flags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr SetProcessDpiAwarenessContext(IntPtr v);
}
"@
try { [void][W]::SetProcessDpiAwarenessContext([IntPtr](-4)) } catch { }

$A = [System.Windows.Automation.AutomationElement]
$T = [System.Windows.Automation.TreeScope]
function Por-Id($pai, $id) { $pai.FindFirst($T::Descendants, (New-Object System.Windows.Automation.PropertyCondition($A::AutomationIdProperty, $id))) }
function Por-Nome($pai, $nome) { $pai.FindFirst($T::Descendants, (New-Object System.Windows.Automation.PropertyCondition($A::NameProperty, $nome))) }
$TOPO = [IntPtr](-1); $NAO_TOPO = [IntPtr](-2)
$X0 = 1366; $Y0 = 0; $LARG = 1366; $ALT = 720     # segunda tela (area util)

function Deslizar($el) {
  $r = $el.Current.BoundingRectangle
  $ax = [int]($r.X + $r.Width / 2); $ay = [int]($r.Y + $r.Height / 2)
  $p = New-Object W+POINT; [void][W]::GetCursorPos([ref]$p)
  if ($p.X -lt $X0 -or $p.X -gt ($X0 + $LARG)) { $p.X = $X0 + 700; $p.Y = 400 }
  for ($i = 1; $i -le 20; $i++) {
    $t = $i / 20; $e = 1 - [Math]::Pow(1 - $t, 3)
    [void][W]::SetCursorPos([int]($p.X + ($ax - $p.X) * $e), [int]($p.Y + ($ay - $p.Y) * $e))
    Start-Sleep -Milliseconds 20
  }
  Start-Sleep -Milliseconds 220
}
function Acionar($el) {
  if ($null -eq $el) { throw 'elemento nao encontrado' }
  Deslizar $el
  $o = $null
  if ($el.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$o)) { $o.Invoke() }
  elseif ($el.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$o)) { $o.Select() }
  elseif ($el.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern, [ref]$o)) { $o.Toggle() }
  else { throw 'elemento sem acao' }
  Start-Sleep -Milliseconds 650
}
function Item-Pessoa($janela, $texto) {
  $lista = Por-Id $janela 'PeopleList'
  foreach ($item in $lista.FindAll($T::Children, [System.Windows.Automation.Condition]::TrueCondition)) {
    if ($item.FindFirst($T::Descendants, (New-Object System.Windows.Automation.PropertyCondition($A::NameProperty, $texto)))) { return $item }
  }
  return $null
}
$marcas = New-Object System.Collections.ArrayList
function Marca($nome) { [void]$marcas.Add(("{0}`t{1:0.000}" -f $nome, $relogio.Elapsed.TotalSeconds)) }

New-Item -ItemType Directory -Force $Saida | Out-Null
$clipAnterior = $null
try { $clipAnterior = Get-Clipboard -Raw } catch { }

$p = Start-Process -FilePath $Exe -ArgumentList '--data', "`"$Dados`"" -PassThru
for ($i = 0; $i -lt 60; $i++) { Start-Sleep -Milliseconds 500; $p.Refresh(); if ($p.MainWindowHandle -ne 0) { break } }
$h = $p.MainWindowHandle
[void][W]::ShowWindow($h, 9)
[void][W]::SetWindowPos($h, $TOPO, $X0, $Y0, $LARG, $ALT, 0x0040)
Start-Sleep -Seconds 6
$janela = $A::FromHandle($h)
$ff = $null
try {
  # estado inicial: Ana selecionada
  $ana = Item-Pessoa $janela 'Ana Beatriz Moreira'
  $ana.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select()
  Start-Sleep -Milliseconds 800
  [void][W]::SetCursorPos($X0 + 900, 380)

  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $Ffmpeg
  $psi.Arguments = "-hide_banner -loglevel error -f gdigrab -framerate 30 -draw_mouse 1 -offset_x $X0 -offset_y $Y0 -video_size ${LARG}x${ALT} -i desktop -c:v libx264 -preset ultrafast -crf 12 -pix_fmt yuv420p -y `"$Saida\bruto.mkv`""
  $psi.UseShellExecute = $false; $psi.RedirectStandardInput = $true; $psi.CreateNoWindow = $true
  $relogio = [System.Diagnostics.Stopwatch]::StartNew()
  $ff = [System.Diagnostics.Process]::Start($psi)
  Start-Sleep -Milliseconds 1500

  # 1) cadastro e previa
  Marca 'cadastro-inicio'
  Acionar (Item-Pessoa $janela 'Carlos Eduardo Nunes'); Start-Sleep -Milliseconds 900
  $busca = Por-Id $janela 'SearchBox'
  Deslizar $busca
  $vp = $busca.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
  foreach ($txt in @('a', 'an', 'ana')) { $vp.SetValue($txt); Start-Sleep -Milliseconds 330 }
  Start-Sleep -Milliseconds 600
  Acionar (Item-Pessoa $janela 'Ana Beatriz Moreira'); Start-Sleep -Milliseconds 700
  Acionar (Por-Id $janela 'BackButton'); Start-Sleep -Milliseconds 1300
  Acionar (Por-Id $janela 'FrontButton'); Start-Sleep -Milliseconds 700
  $vp.SetValue(''); Start-Sleep -Milliseconds 500
  Marca 'cadastro-fim'

  # 2) foto
  Marca 'foto-inicio'
  Acionar (Por-Id $janela 'PhotoScaleUpButton'); Start-Sleep -Milliseconds 300
  Acionar (Por-Id $janela 'PhotoScaleUpButton'); Start-Sleep -Milliseconds 900
  Acionar (Por-Id $janela 'PhotoScaleResetButton'); Start-Sleep -Milliseconds 600
  Acionar (Por-Id $janela 'SaveButton'); Start-Sleep -Milliseconds 900
  Marca 'foto-fim'

  # 3) cadastro em lote (colar linhas do Excel)
  Marca 'lote-inicio'
  Acionar (Por-Nome $janela 'Abrir cadastro em lote'); Start-Sleep -Milliseconds 900
  [System.Windows.Forms.Clipboard]::SetText([System.IO.File]::ReadAllText($Lote, [System.Text.Encoding]::UTF8))
  $grade = Por-Id $janela 'EntriesGrid'
  Deslizar $grade
  [void][W]::SetForegroundWindow($h)
  $grade.SetFocus(); Start-Sleep -Milliseconds 400
  [System.Windows.Forms.SendKeys]::SendWait('^v'); Start-Sleep -Milliseconds 2600
  Marca 'lote-fim'

  # 4) impressao e conferencia
  Marca 'impressao-inicio'
  Acionar (Por-Id $janela 'NavPrint'); Start-Sleep -Milliseconds 700
  Acionar (Por-Id $janela 'ToggleSelectionButton'); Start-Sleep -Milliseconds 900
  Acionar (Por-Id $janela 'HeaderPrintButton'); Start-Sleep -Milliseconds 1200
  $conf = $janela.FindFirst($T::Descendants, (New-Object System.Windows.Automation.PropertyCondition($A::ControlTypeProperty, [System.Windows.Automation.ControlType]::Window)))
  if ($null -eq $conf) { throw 'conferencia nao abriu' }
  $hc = [IntPtr]$conf.Current.NativeWindowHandle
  [void][W]::SetWindowPos($hc, $TOPO, $X0 + 133, $Y0, 1100, $ALT, 0x0040)
  Start-Sleep -Milliseconds 400
  Marca 'conferencia-pronta'
  Start-Sleep -Milliseconds 1400
  Acionar (Por-Id $conf 'NextButton'); Start-Sleep -Milliseconds 1800
  Acionar (Por-Nome $conf 'Fechar'); Start-Sleep -Milliseconds 600
  Marca 'impressao-fim'

  # 5) configuracoes
  Marca 'config-inicio'
  Acionar (Por-Id $janela 'NavSettings'); Start-Sleep -Milliseconds 900
  $rolagem = Por-Id $janela 'WorkspaceScroll'
  $sp = $null
  if ($rolagem -and $rolagem.TryGetCurrentPattern([System.Windows.Automation.ScrollPattern]::Pattern, [ref]$sp) -and $sp.Current.VerticallyScrollable) {
    for ($v = 5; $v -le 100; $v += 5) { $sp.SetScrollPercent(-1, $v); Start-Sleep -Milliseconds 90 }
    Start-Sleep -Milliseconds 1200
  } else { Start-Sleep -Milliseconds 2500 }
  Marca 'config-fim'
  Start-Sleep -Milliseconds 500
}
finally {
  if ($ff) { try { $ff.StandardInput.Write('q'); $ff.StandardInput.Close() } catch { }; [void]$ff.WaitForExit(20000) }
  $total = if ($relogio) { $relogio.Elapsed.TotalSeconds } else { 0 }
  $marcas | Set-Content -Path (Join-Path $Saida 'marcas.tsv') -Encoding ASCII
  ("total`t{0:0.000}" -f $total) | Add-Content -Path (Join-Path $Saida 'marcas.tsv') -Encoding ASCII
  if ($null -ne $clipAnterior) { try { Set-Clipboard -Value $clipAnterior } catch { } }
  try { [void][W]::SetWindowPos($h, $NAO_TOPO, 0, 0, 0, 0, 0x0003) } catch { }
  [void]$p.CloseMainWindow()
  for ($i = 0; $i -lt 20; $i++) { Start-Sleep -Milliseconds 500; if ($p.HasExited) { break } }
  if (-not $p.HasExited) { 'o app de demonstracao ficou aberto' } else { 'app de demonstracao fechado' }
}
