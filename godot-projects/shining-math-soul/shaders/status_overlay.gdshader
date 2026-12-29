shader_type canvas_item;

uniform int status_mode = 0; // 0=none, 1=burn, 2=freeze, 3=shock, 4=poison, 5=dark
uniform float status_intensity : hint_range(0.0, 1.0) = 0.0;
uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;

void fragment() {
	vec4 tex = texture(TEXTURE, UV);
	vec3 rgb = tex.rgb;
	if (tex.a > 0.1 && status_intensity > 0.01) {
		if (status_mode == 1) {
			float f = 0.5 + 0.5 * sin(TIME * 14.0 + UV.y * 8.0);
			rgb = mix(rgb, vec3(1.0, 0.42, 0.08), status_intensity * (0.32 + 0.25 * f));
		} else if (status_mode == 2) {
			float glint = 0.5 + 0.5 * sin(UV.x * 16.0 - UV.y * 16.0 + TIME * 5.0);
			rgb = mix(rgb, vec3(0.45, 0.88, 1.0), status_intensity * (0.55 + 0.18 * glint));
		} else if (status_mode == 3) {
			float zap = step(0.5, fract(TIME * 10.0 + UV.y * 4.0));
			rgb = mix(rgb, vec3(1.0, 0.94, 0.35), status_intensity * (0.30 + 0.35 * zap));
		} else if (status_mode == 4) {
			float bub = 0.5 + 0.5 * sin(TIME * 8.0 + UV.x * 12.0);
			rgb = mix(rgb, vec3(0.55, 0.92, 0.22), status_intensity * (0.35 + 0.20 * bub));
		} else if (status_mode == 5) {
			rgb = mix(rgb, vec3(0.58, 0.22, 0.88), status_intensity * 0.45);
		}
	}
	rgb = mix(rgb, vec3(1.0), flash_amount);
	COLOR = vec4(rgb, tex.a) * COLOR;
}
