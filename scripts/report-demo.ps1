# Local demonstration only. No files, accounts, network or business data.
Add-Type -AssemblyName System.Windows.Forms
[Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object Windows.Forms.Form
$form.Text = "Lui | Practice report"
$form.StartPosition = "CenterScreen"
$form.ClientSize = New-Object Drawing.Size(470, 220)
$form.BackColor = [Drawing.Color]::FromArgb(244,240,255)
$button = New-Object Windows.Forms.Button
$button.Font = New-Object Drawing.Font("Segoe UI", 16)
$button.Size = New-Object Drawing.Size(340, 90)
$button.Location = New-Object Drawing.Point(65, 65)
$button.FlatStyle = "Flat"
$button.BackColor = [Drawing.Color]::FromArgb(78,53,142)
$button.ForeColor = [Drawing.Color]::White
$button.Text = "Open reports"
$button.Add_Click({
  switch ($button.Text) {
    "Open reports" { $button.Text = "View details" }
    "View details" { $button.Text = "Report ready" }
    "Report ready" { $button.Text = "Open reports" }
  }
})
$form.Controls.Add($button)
try { [Windows.Forms.Application]::Run($form) } finally { $form.Dispose() }
