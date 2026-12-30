shader_type canvas_item;

uniform float shield_ratio : hint_range(0.0, 1.0) = 1.0;
uniform float crack_amount : hint_range(0.0, 1.0) = 0.0;
uniform vec4 shield_color : source_color = vec4(0.22, 0.74, 0.97, 0.85);
uniform float pulse_time = 0.0;
uniform float reduced_motion : hint_range(0.0, 1.0) = 0.0;

void fragment() {
	vec2 centered = UV - vec2(0.5);
	float dist = length(centered) * 2.0;
	if (shield_ratio <= 0.01 || dist > 1.0) {
		COLOR = vec4(0.0);
	} else {
		float ang = atan(centered.y, centered.x);
		float hex_wave = 0.03 * cos(ang * 6.0 + pulse_time * (1.0 - reduced_motion));
		float ring_r = 0.86 + hex_wave;
		float rim = smoothstep(ring_r - 0.12, ring_r, dist) * (1.0 - smoothstep(ring_r, 1.0, dist));
		float inner = smoothstep(0.35, 0.95, dist) * 0.18;

		// Subtle hex-grid shimmer lines
		float gx = abs(fract(UV.x * 8.0 + 0.5) - 0.5);
		float gy = abs(fract(UV.y * 8.0 + 0.5) - 0.5);
		float grid = (1.0 - smoothstep(0.04, 0.11, min(gx, gy))) * 0.24;

		// Crack fractures grow as shield layers break
		float crack_noise = abs(sin(ang * 5.0 + dist * 14.0));
		float crack = (1.0 - smoothstep(0.02, 0.09 * max(crack_amount, 0.01), crack_noise)) * step(0.15, crack_amount);

		float pulse = mix(0.84 + 0.16 * sin(pulse_time * 4.5), 0.92, step(0.5, reduced_motion));
		float alpha = (rim * 1.15 + inner + grid * rim) * pulse * clamp(0.35 + shield_ratio * 0.65, 0.0, 1.0);
		vec3 col = mix(shield_color.rgb, vec3(1.0, 0.96, 0.78), crack * 0.85);
		alpha = clamp(alpha + crack * 0.45 * (1.0 - smoothstep(ring_r, 1.0, dist)), 0.0, 0.92);
		COLOR = vec4(col, alpha * shield_color.a);
	}
}
