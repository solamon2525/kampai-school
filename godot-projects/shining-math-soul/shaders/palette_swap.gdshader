shader_type canvas_item;

uniform vec4 src_primary : source_color = vec4(0.231, 0.510, 0.965, 1.0);
uniform vec4 src_secondary : source_color = vec4(0.118, 0.227, 0.541, 1.0);
uniform vec4 src_accent : source_color = vec4(0.980, 0.800, 0.082, 1.0);

uniform vec4 dst_primary : source_color = vec4(0.231, 0.510, 0.965, 1.0);
uniform vec4 dst_secondary : source_color = vec4(0.118, 0.227, 0.541, 1.0);
uniform vec4 dst_accent : source_color = vec4(0.980, 0.800, 0.082, 1.0);

uniform float swap_strength : hint_range(0.0, 1.0) = 0.0;
uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;
uniform vec4 flash_color : source_color = vec4(1.0, 1.0, 1.0, 1.0);
uniform float charge_glow : hint_range(0.0, 1.0) = 0.0;
uniform vec4 charge_color : source_color = vec4(0.22, 0.74, 0.97, 1.0);

void fragment() {
	vec4 tex = texture(TEXTURE, UV);
	vec3 rgb = tex.rgb;
	if (tex.a > 0.1 && swap_strength > 0.01) {
		float d1 = distance(rgb, src_primary.rgb);
		float d2 = distance(rgb, src_secondary.rgb);
		float d3 = distance(rgb, src_accent.rgb);
		if (d1 < 0.22) {
			rgb = mix(rgb, dst_primary.rgb, swap_strength);
		} else if (d2 < 0.22) {
			rgb = mix(rgb, dst_secondary.rgb, swap_strength);
		} else if (d3 < 0.22) {
			rgb = mix(rgb, dst_accent.rgb, swap_strength);
		}
	}
	if (charge_glow > 0.01 && tex.a > 0.1) {
		float pulse = 0.5 + 0.5 * sin(TIME * 14.0);
		rgb = mix(rgb, charge_color.rgb, charge_glow * (0.28 + 0.22 * pulse));
	}
	rgb = mix(rgb, flash_color.rgb, flash_amount);
	COLOR = vec4(rgb, tex.a) * COLOR;
}
