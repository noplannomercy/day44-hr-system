'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

type HiringLineChartProps = {
  data: Array<{
    month: string;
    입사: number;
    퇴사: number;
  }>;
};

export function HiringLineChart({ data }: HiringLineChartProps) {
  if (data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground">
        데이터가 없습니다
      </div>
    );
  }

  // Format month labels (YYYY-MM -> MM월)
  const formattedData = data.map(d => ({
    ...d,
    month: `${d.month.split('-')[1]}월`,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={formattedData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Line
          type="monotone"
          dataKey="입사"
          stroke="#0088FE"
          strokeWidth={2}
          activeDot={{ r: 8 }}
        />
        <Line
          type="monotone"
          dataKey="퇴사"
          stroke="#FF8042"
          strokeWidth={2}
          activeDot={{ r: 8 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
