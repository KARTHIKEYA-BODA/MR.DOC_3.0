// Keep the illustrated stage as the default. Add ?preview3d=1 when
// explicitly reviewing the GLB character through a local server.
if (location.protocol !== "file:" && new URLSearchParams(location.search).get("preview3d") === "1") {
  var mrdocStage = document.createElement("script");
  mrdocStage.type = "module";
  mrdocStage.src = "mrdoc3d.js?v=illustrated-20261022";
  document.body.appendChild(mrdocStage);
}
