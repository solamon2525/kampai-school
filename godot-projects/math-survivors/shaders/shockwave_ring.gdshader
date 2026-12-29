shader_type canvas_item;
render_mode blend_add;

uniform vec4 ring_color : source_color = vec4(0.22, 0.74, 0.97, 1.0);
uniform float progress : hint_range(0.0, 1.0) = 0.0;
uniform float thickness : hint_range(0.03, 0.35) = 0.14;
uniform float double_wave : hint_range(0.0, 1.0) = 1.0;

void fragment() {
	vec2 centered = (UV - vec2(0.5)) * 2.0;
	float dist = length(centered);
	float p = clamp(progress, 0.001, 1.0);
	float outer_r = p;
	float inner_r = max(0.0, outer_r - thickness * (1.0 - p * 0.45));

	float band1 = smoothstep(inner_r - 0.04, inner_r + 0.02, dist) * (1.0 - smoothstep(outer_r - 0.02, outer_r + 0.04, dist));
	float core1 = smoothstep(outer_r - thickness * 0.42, outer_r - 0.02, dist) * (1.0 - smoothstep(outer_r - 0.01, outer_r + 0.02, dist));

	float r2 = max(0.0, p * 0.72);
	float band2 = double_wave * smoothstep(r2 - thickness * 0.65, r2 - 0.01, dist) * (1.0 - smoothstep(r2, r2 + 0.04, dist)) * 0.55;

	float fade = pow(1.0 - p, 1.25);
	float alpha = clamp((band1 + band2) * fade * ring_color.a, 0.0, 1.0);
	vec3 col = mix(ring_color.rgb, vec3(1.0, 1.0, 1.0), clamp(core1 * 0.75, 0.0, 0.85));
	COLOR = vec4(col, alpha);
}
