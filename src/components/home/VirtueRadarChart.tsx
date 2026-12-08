import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';

export interface VirtueRadarDatum {
  name: string;
  score: number;
  fullMark: number;
}

interface VirtueRadarChartProps {
  data: VirtueRadarDatum[];
  maxVirtueScore: number;
}

export default function VirtueRadarChart({ data, maxVirtueScore }: VirtueRadarChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
        <PolarGrid stroke="#e2e8f0" strokeDasharray="3 3" />
        <PolarAngleAxis
          dataKey="name"
          tick={{ fill: '#475569', fontSize: 8, fontWeight: 700 }}
        />
        <PolarRadiusAxis
          angle={30}
          domain={[0, maxVirtueScore]}
          tick={false}
        />
        <Radar
          name="คะแนนพลังความดี"
          dataKey="score"
          stroke="#d97706"
          fill="#f59e0b"
          fillOpacity={0.3}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
