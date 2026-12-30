shader_type canvas_item;

uniform vec4 tint_color : source_color = vec4(0.22, 0.74, 0.97, 0.16);
uniform float vignette_strength : hint_range(0.0, 1.0) = 0.22;
uniform float haze_strength : hint_range(0.0, 1.0) = 0.07;
uniform float time_sec = 0.0;
uniform float reduced_motion : hint_range(0.0, 1.0) = 0.0;

void fragment() {
	vec2 d = (UV - vec2(0.5)) * vec2(1.15, 1.0);
	float vig = smoothstep(0.38, 0.92, length(d));
	float wave = mix(sin(UV.x * 10.0 + time_sec * 0.6) * 0.5 + 0.5, 0.5, step(0.5, reduced_motion));
	float horizon_haze = smoothstep(0.20, 0.42, UV.y) * (1.0 - smoothstep(0.42, 0.68, UV.y));
	float a = vig * vignette_strength * tint_color.a * 2.2 + horizon_haze * haze_strength * (0.65 + 0.35 * wave);
	COLOR = vec4(tint_color.rgb, clamp(a, 0.0, 0.45));
}
