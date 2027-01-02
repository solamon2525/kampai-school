class_name CustomSpriteLoader
extends RefCounted
## Crash-proof Character Studio Base64 PNG decoder & frame slicer.
## Strictly validates Base64 encoding, PNG magic signature, chunk integrity,
## and IEND trailer BEFORE calling Image.load_png_from_buffer() so corrupt,
## empty, non-PNG, or truncated payloads return null silently with ZERO errors.

const MAX_B64_LEN: int = 4 * 1024 * 1024
const MIN_DIM: int = 32
const MAX_DIM: int = 2048
const PNG_MAGIC: Array[int] = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
const BASE64_CHARS: String = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"

static func decode_png_base64(b64: String) -> ImageTexture:
	if b64.is_empty() or b64.length() > MAX_B64_LEN:
		return null

	var clean: String = b64.strip_edges()
	if clean.is_empty():
		return null

	# Strip optional data URL prefix — reject non-PNG data URLs cleanly.
	var lower: String = clean.to_lower()
	if lower.begins_with("data:"):
		var png_prefix: String = "data:image/png;base64,"
		if not lower.begins_with(png_prefix):
			return null
		clean = clean.substr(png_prefix.length())

	# Strip embedded whitespace/newlines common in wrapped base64.
	clean = clean.replace("\n", "").replace("\r", "").replace(" ", "").replace("\t", "")
	if clean.length() < 32 or (clean.length() % 4) != 0:
		return null

	if not _is_valid_base64(clean):
		return null

	var raw: PackedByteArray = Marshalls.base64_to_raw(clean)
	if not _is_valid_png_structure(raw):
		return null

	var img := Image.new()
	var err: Error = img.load_png_from_buffer(raw)
	if err != OK:
		return null
	var w: int = img.get_width()
	var h: int = img.get_height()
	if w < MIN_DIM or h < MIN_DIM or w > MAX_DIM or h > MAX_DIM:
		return null

	return ImageTexture.create_from_image(img)

static func _is_valid_base64(s: String) -> bool:
	var n: int = s.length()
	var pad_count: int = 0
	if s[n - 1] == "=":
		pad_count += 1
		if n >= 2 and s[n - 2] == "=":
			pad_count += 1
	var body_len: int = n - pad_count
	for i: int in range(body_len):
		var ch: String = s[i]
		if ch == "=" or BASE64_CHARS.find(ch) < 0:
			return false
	return true

static func _read_u32_be(raw: PackedByteArray, offset: int) -> int:
	return (
		(int(raw[offset]) << 24)
		| (int(raw[offset + 1]) << 16)
		| (int(raw[offset + 2]) << 8)
		| int(raw[offset + 3])
	)

static func _is_valid_png_structure(raw: PackedByteArray) -> bool:
	# Minimum PNG = 8 magic + 25 IHDR chunk + 12 IEND chunk = 45 bytes
	if raw.size() < 45:
		return false
	for i: int in range(8):
		if raw[i] != PNG_MAGIC[i]:
			return false

	# Walk chunks to guarantee valid IHDR dimensions and complete non-truncated IEND.
	var pos: int = 8
	var saw_ihdr: bool = false
	var saw_idat: bool = false
	var saw_iend: bool = false
	var chunk_guard: int = 0
	while pos + 12 <= raw.size() and chunk_guard < 4096:
		chunk_guard += 1
		var chunk_len: int = _read_u32_be(raw, pos)
		if chunk_len < 0 or pos + 12 + chunk_len > raw.size():
			return false
		var t0: int = raw[pos + 4]
		var t1: int = raw[pos + 5]
		var t2: int = raw[pos + 6]
		var t3: int = raw[pos + 7]
		var is_ihdr: bool = (t0 == 0x49 and t1 == 0x48 and t2 == 0x44 and t3 == 0x52)
		var is_idat: bool = (t0 == 0x49 and t1 == 0x44 and t2 == 0x41 and t3 == 0x54)
		var is_iend: bool = (t0 == 0x49 and t1 == 0x45 and t2 == 0x4E and t3 == 0x44)
		if not saw_ihdr:
			if not is_ihdr or chunk_len != 13:
				return false
			var w: int = _read_u32_be(raw, pos + 8)
			var h: int = _read_u32_be(raw, pos + 12)
			if w < MIN_DIM or h < MIN_DIM or w > MAX_DIM or h > MAX_DIM:
				return false
			saw_ihdr = true
		elif is_idat:
			saw_idat = true
		elif is_iend:
			if chunk_len != 0:
				return false
			saw_iend = true
			break
		pos += 12 + chunk_len
	return saw_ihdr and saw_idat and saw_iend

static func compute_frame_rect(tex: Texture2D, state: String, anim_time: float) -> Rect2:
	if tex == null:
		return Rect2()
	var w: int = tex.get_width()
	var h: int = tex.get_height()
	if w <= 0 or h <= 0:
		return Rect2()

	# 8x1 horizontal strip (built-in Hi-bit hero strips: 512x64)
	if float(w) / float(h) >= 4.0:
		var fw: float = float(w) / 8.0
		var fh: float = float(h)
		var frame_idx: int = 0
		match state:
			"idle", "land":
				frame_idx = 0
			"run", "fever_run":
				frame_idx = 1 + (int(floor(maxf(0.0, anim_time) * 10.0)) % 3)
			"jump", "fall", "glide", "slam":
				frame_idx = 4
			"slide":
				frame_idx = 5
			"dash":
				frame_idx = 6
			"happy", "victory", "win", "hurt", "defeat":
				frame_idx = 7
			_:
				frame_idx = 0
		return Rect2(float(frame_idx) * fw, 0.0, fw, fh)

	# Standard Kampai Character Studio 4x4 grid (aspect ~ 1.0)
	var cw: float = float(w) / 4.0
	var ch: float = float(h) / 4.0
	var row: int = 0
	match state:
		"idle", "land":
			row = 0
		"run", "fever_run":
			row = 1
		"jump", "fall", "glide", "slam", "dash", "slide":
			row = 2
		"happy", "victory", "win", "hurt", "defeat":
			row = 3
		_:
			row = 0
	var col: int = int(floor(maxf(0.0, anim_time) * 8.0)) % 4
	return Rect2(float(col) * cw, float(row) * ch, cw, ch)
