shader_type canvas_item;

uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;
uniform vec4 flash_color : source_color = vec4(1.0, 1.0, 1.0, 1.0);
uniform float aura_strength : hint_range(0.0, 1.0) = 0.0;
uniform vec4 aura_color : source_color = vec4(1.0, 0.85, 0.2, 1.0);

void fragment() {
	vec4 tex = texture(TEXTURE, UV);
	float alpha = tex.a;
	if (aura_strength > 0.01 && alpha < 0.1) {
		vec2 px = TEXTURE_PIXEL_SIZE * 1.5;
		float nb = 0.0;
		nb = max(nb, texture(TEXTURE, UV + vec2(px.x, 0.0)).a);
		nb = max(nb, texture(TEXTURE, UV - vec2(px.x, 0.0)).a);
		nb = max(nb, texture(TEXTURE, UV + vec2(0.0, px.y)).a);
		nb = max(nb, texture(TEXTURE, UV - vec2(0.0, px.y)).a);
		if (nb > 0.25) {
			COLOR = vec4(aura_color.rgb, aura_color.a * aura_strength * COLOR.a);
		} else {
			COLOR = vec4(0.0, 0.0, 0.0, 0.0);
		}
	} else {
		vec3 mixed = mix(tex.rgb, flash_color.rgb, flash_amount);
		COLOR = vec4(mixed, alpha * COLOR.a);
	}
}
