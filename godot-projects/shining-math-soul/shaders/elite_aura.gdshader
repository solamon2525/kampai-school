shader_type canvas_item;

uniform vec4 aura_color : source_color = vec4(0.98, 0.80, 0.08, 0.95);
uniform float aura_strength : hint_range(0.0, 1.0) = 0.85;
uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;
uniform vec4 status_tint : source_color = vec4(1.0, 1.0, 1.0, 0.0);

void fragment() {
	vec4 tex = texture(TEXTURE, UV);
	vec2 px = TEXTURE_PIXEL_SIZE;
	float edge = 0.0;
	edge = max(edge, texture(TEXTURE, UV + vec2(px.x, 0.0)).a);
	edge = max(edge, texture(TEXTURE, UV - vec2(px.x, 0.0)).a);
	edge = max(edge, texture(TEXTURE, UV + vec2(0.0, px.y)).a);
	edge = max(edge, texture(TEXTURE, UV - vec2(0.0, px.y)).a);
	float pulse = 0.65 + 0.35 * sin(TIME * 7.5);
	if (tex.a < 0.1 && edge > 0.35 && aura_strength > 0.01) {
		COLOR = vec4(aura_color.rgb, aura_color.a * aura_strength * pulse);
	} else {
		vec3 col = mix(tex.rgb, status_tint.rgb, status_tint.a);
		col = mix(col, vec3(1.0), flash_amount);
		COLOR = vec4(col, tex.a) * COLOR;
	}
}
