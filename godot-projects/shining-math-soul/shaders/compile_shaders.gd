extends SceneTree

const SHADERS: Array[String] = [
	"res://shaders/palette_swap.gdshader",
	"res://shaders/hit_flash.gdshader",
	"res://shaders/elite_aura.gdshader",
	"res://shaders/shockwave_ring.gdshader",
	"res://shaders/status_overlay.gdshader",
]

func _initialize() -> void:
	var ok: bool = true
	for path: String in SHADERS:
		print("compiling shader: " + path)
		var sh: Resource = load(path)
		if sh == null or not (sh is Shader):
			printerr("FAILED to load shader: " + path)
			ok = false
			continue
		var code: String = (sh as Shader).code
		if code.strip_edges().is_empty():
			printerr("EMPTY shader code: " + path)
			ok = false
	if ok:
		print("Compiled %d shaders cleanly" % SHADERS.size())
		quit(0)
	else:
		quit(1)
