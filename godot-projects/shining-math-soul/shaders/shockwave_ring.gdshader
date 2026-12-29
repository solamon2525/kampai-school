shader_type canvas_item;
render_mode blend_add;

uniform vec4 ring_color : source_color = vec4(0.22, 0.74, 0.97, 0.95);
uniform float progress : hint_range(0.0, 1.0) = 0.25;
uniform float thickness : hint_range(0.02, 0.35) = 0.13;

void fragment() {
	vec2 uv = UV * 2.0 - 1.0;
	float r = length(uv);
	if (r > 1.0) {
		discard;
	}
	float outer_r = mix(0.14, 0.96, progress);
	float dist1 = abs(r - outer_r);
	float ring1 = smoothstep(thickness, 0.0, dist1);
	float inner_r = max(0.05, outer_r - 0.19);
	float dist2 = abs(r - inner_r);
	float ring2 = smoothstep(thickness * 0.62, 0.0, dist2) * 0.55;
	float fade = (1.0 - progress * 0.85) * smoothstep(1.0, 0.86, r);
	float intensity = clamp(ring1 + ring2, 0.0, 1.0);
	vec3 col = mix(ring_color.rgb, vec3(1.0, 1.0, 1.0), ring1 * 0.45);
	COLOR = vec4(col, intensity * fade * ring_color.a);
}
