"use client";

import { Card, CardContent } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { fetchStudiedDays } from "../../actions";

function generateCalendar(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const lastDate = new Date(year, month + 1, 0).getDate();
  const startDay = firstDay.getDay(); // 日曜=0

  const days = [];

  for (let i = 0; i < startDay; i++) {
    days.push(null);
  }

  for (let d = 1; d <= lastDate; d++) {
    days.push(d);
  }

  return days;
}

type Props = {
  initialStudiedDays: number[];
  initialYear: number;
  initialMonth: number;
};

export const Calendar = ({
  initialStudiedDays,
  initialYear,
  initialMonth,
}: Props) => {
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [studiedDays, setStudiedDays] = useState<number[]>(initialStudiedDays);

  useEffect(() => {
    // JSの月は0始まり、バックエンドは1始まり
    fetchStudiedDays(year, month + 1).then((result) => {
      if (result.ok) setStudiedDays(result.data.studiedDays);
    });
  }, [year, month]);

  const days = generateCalendar(year, month);

  const changeMonth = (diff: number) => {
    const date = new Date(year, month + diff);
    setYear(date.getFullYear());
    setMonth(date.getMonth());
  };

  return (
    <Card className="h-full gap-0">
      <CardContent>
        {/* ヘッダー */}
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() => changeMonth(-1)}
            className="rounded border px-3 py-1"
          >
            ←
          </button>

          <h2 className="font-semibold">
            {year}年 / {month + 1}月
          </h2>

          <button
            onClick={() => changeMonth(1)}
            className="rounded border px-3 py-1"
          >
            →
          </button>
        </div>

        {/* 曜日 */}
        <div className="mb-2 grid grid-cols-7 text-center text-sm font-medium">
          <div>日</div>
          <div>月</div>
          <div>火</div>
          <div>水</div>
          <div>木</div>
          <div>金</div>
          <div>土</div>
        </div>

        {/* 日付 */}
        <div className="grid grid-cols-7 gap-2 text-center">
          {days.map((day, i) => {
            const studied = studiedDays.includes(day ?? -1);

            return (
              <div
                key={i}
                className="relative flex h-8 items-center justify-center rounded border"
              >
                {day && (
                  <>
                    <span>{day}</span>

                    {studied && (
                      <span className="absolute top-1 right-1 text-green-500">
                        ✓
                      </span>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
