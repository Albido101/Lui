const fs = require("node:fs");
const { Resvg } = require("@resvg/resvg-js");
const data = fs.readFileSync("assets/icon.png").toString("base64");
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1024 1024" width="1024" height="1024"><image width="1024" height="1024" xlink:href="data:image/png;base64,' +
  data +
  '"/></svg>';
for (const [name, width] of [
  ["tray", 36],
  ["tray@2x", 72],
  ["jiwa", 256],
]) {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: width } })
    .render()
    .asPng();
  fs.writeFileSync("assets/" + name + ".png", png);
  if (width === 256)
    fs.writeFileSync(
      "assets/icon.svg",
      svg.replace(data, png.toString("base64")),
    );
}
