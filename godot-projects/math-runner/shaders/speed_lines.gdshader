shader_type canvas_item;

uniform float intensity : hint_range(0.0, 1.0) = 0.0;
uniform float scroll_time = 0.0;
uniform vec4 line_color : source_color = vec4(1.0, 0.95, 0.62, 0.72);
uniform float reduced_motion : hint_range(0.0, 1.0) = 0.0;

float hash11(float p) {
	p = fract(p * 0.1031);
	p *= p + 33.33;
	p *= p + p;
	return fract(p);
}

void fragment() {
	float eff = intensity * (1.0 - step(0.5, reduced_motion));
	if (eff <= 0.005) {
		COLOR = vec4(0.0);
	} else {
		float edge_mask = smoothstep(0.18, 0.50, abs(UV.y - 0.5));
		float band = floor(UV.y * 46.0);
		float h = hash11(band + 13.7);
		float speed = 2.6 + h * 3.8;
		float streak = fract(UV.x * (1.2 + h * 1.4) + scroll_time * speed + h * 10.0);
		float line = smoothstep(0.76, 0.92, streak) * step(0.45, h);
		float side_fade = smoothstep(0.0, 0.15, UV.x) * (0.45 + 0.55 * UV.x);
		float alpha = line * edge_mask * side_fade * eff * line_color.a;
		COLOR = vec4(line_color.rgb, clamp(alpha, 0.0, 0.75));
	}
}
