"use client";

import { useState, useEffect, useCallback } from "react";
import { AppData, Staff, Location, ShiftRecord } from "@/types";
import {
  loadData,
  saveData,
  generateId,
  formatDuration,
  formatTime,
  formatDate,
} from "@/lib/storage";

type Tab = "dashboard" | "clock" | "summary" | "settings";

export default function Home() {
  const [data, setData] = useState<AppData>({ staff: [], locations: [], shifts: [] });
  const [tab, setTab] = useState<Tab>("dashboard");
  const [now, setNow] = useState(new Date());

  // Settings form state
  const [newStaffName, setNewStaffName] = useState("");
  const [newLocationName, setNewLocationName] = useState("");

  // Clock in/out form state
  const [selectedStaff, setSelectedStaff] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");

  useEffect(() => {
    setData(loadData());
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);

  const update = useCallback((next: AppData) => {
    setData(next);
    saveData(next);
  }, []);

  // Active shifts = shifts without clockOut
  const activeShifts = data.shifts.filter((s) => !s.clockOut);

  // Clock in
  const handleClockIn = () => {
    if (!selectedStaff || !selectedLocation) return;
    if (activeShifts.some((s) => s.staffId === selectedStaff)) {
      alert("このスタッフはすでに出勤中です。");
      return;
    }
    const record: ShiftRecord = {
      id: generateId(),
      staffId: selectedStaff,
      locationId: selectedLocation,
      clockIn: new Date().toISOString(),
    };
    update({ ...data, shifts: [...data.shifts, record] });
    setSelectedStaff("");
    setSelectedLocation("");
  };

  // Clock out
  const handleClockOut = (shiftId: string) => {
    const shifts = data.shifts.map((s) =>
      s.id === shiftId ? { ...s, clockOut: new Date().toISOString() } : s
    );
    update({ ...data, shifts });
  };

  // Staff management
  const addStaff = () => {
    const name = newStaffName.trim();
    if (!name) return;
    update({ ...data, staff: [...data.staff, { id: generateId(), name }] });
    setNewStaffName("");
  };

  const removeStaff = (id: string) => {
    if (!confirm("このスタッフを削除しますか？")) return;
    update({ ...data, staff: data.staff.filter((s) => s.id !== id) });
  };

  // Location management
  const addLocation = () => {
    const name = newLocationName.trim();
    if (!name) return;
    update({ ...data, locations: [...data.locations, { id: generateId(), name }] });
    setNewLocationName("");
  };

  const removeLocation = (id: string) => {
    if (!confirm("この場所を削除しますか？")) return;
    update({ ...data, locations: data.locations.filter((l) => l.id !== id) });
  };

  const getStaff = (id: string): Staff | undefined =>
    data.staff.find((s) => s.id === id);
  const getLocation = (id: string): Location | undefined =>
    data.locations.find((l) => l.id === id);

  // Calculate total worked ms for a staff within today
  const getTotalWorkedMs = (staffId: string): number => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return data.shifts
      .filter((s) => {
        const d = new Date(s.clockIn);
        return s.staffId === staffId && d >= today;
      })
      .reduce((acc, s) => {
        const end = s.clockOut ? new Date(s.clockOut) : now;
        return acc + (end.getTime() - new Date(s.clockIn).getTime());
      }, 0);
  };

  const getElapsedMs = (clockIn: string): number =>
    now.getTime() - new Date(clockIn).getTime();

  const tabs: { id: Tab; label: string }[] = [
    { id: "dashboard", label: "ダッシュボード" },
    { id: "clock", label: "打刻" },
    { id: "summary", label: "集計" },
    { id: "settings", label: "設定" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-indigo-700 text-white shadow">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">シフト管理システム</h1>
            <p className="text-indigo-200 text-sm">
              {now.toLocaleDateString("ja-JP", {
                year: "numeric",
                month: "long",
                day: "numeric",
                weekday: "short",
              })}{" "}
              {now.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{activeShifts.length}</div>
            <div className="text-indigo-200 text-sm">現在出勤中</div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 flex">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === t.id
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">

        {/* ダッシュボード */}
        {tab === "dashboard" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">現在のシフト状況</h2>
            {activeShifts.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center text-gray-400">
                現在出勤中のスタッフはいません
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {activeShifts.map((shift) => {
                  const staff = getStaff(shift.staffId);
                  const location = getLocation(shift.locationId);
                  const elapsed = getElapsedMs(shift.clockIn);
                  return (
                    <div
                      key={shift.id}
                      className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-semibold text-gray-900 text-lg">
                            {staff?.name ?? "不明"}
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            <span className="inline-block bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-0.5 rounded">
                              {location?.name ?? "不明"}
                            </span>
                          </div>
                          <div className="text-sm text-gray-500 mt-2">
                            出勤: {formatTime(shift.clockIn)}
                          </div>
                          <div className="text-sm font-medium text-indigo-600 mt-0.5">
                            経過: {formatDuration(elapsed)}
                          </div>
                        </div>
                        <button
                          onClick={() => handleClockOut(shift.id)}
                          className="ml-2 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-medium px-3 py-1.5 rounded-md transition-colors"
                        >
                          退勤
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <h2 className="text-lg font-semibold text-gray-800 pt-2">スタッフ一覧</h2>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">名前</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">状態</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">場所</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">本日勤務時間</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.staff.map((staff) => {
                    const active = activeShifts.find((s) => s.staffId === staff.id);
                    const totalMs = getTotalWorkedMs(staff.id);
                    return (
                      <tr key={staff.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-900">{staff.name}</td>
                        <td className="px-4 py-3">
                          {active ? (
                            <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 text-xs font-medium px-2 py-0.5 rounded-full">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
                              出勤中
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-gray-500 bg-gray-100 text-xs font-medium px-2 py-0.5 rounded-full">
                              退勤
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {active ? getLocation(active.locationId)?.name : "—"}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {totalMs > 0 ? formatDuration(totalMs) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 打刻 */}
        {tab === "clock" && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">出勤打刻</h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    スタッフ
                  </label>
                  <select
                    value={selectedStaff}
                    onChange={(e) => setSelectedStaff(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- 選択してください --</option>
                    {data.staff
                      .filter((s) => !activeShifts.some((a) => a.staffId === s.id))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    配置場所
                  </label>
                  <select
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- 選択してください --</option>
                    {data.locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleClockIn}
                  disabled={!selectedStaff || !selectedLocation}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-md transition-colors"
                >
                  出勤
                </button>
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">退勤打刻</h2>
              {activeShifts.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">
                  出勤中のスタッフはいません
                </p>
              ) : (
                <div className="space-y-2">
                  {activeShifts.map((shift) => {
                    const staff = getStaff(shift.staffId);
                    const location = getLocation(shift.locationId);
                    return (
                      <div
                        key={shift.id}
                        className="flex items-center justify-between bg-gray-50 rounded-md px-4 py-3"
                      >
                        <div>
                          <div className="font-medium text-gray-900">{staff?.name}</div>
                          <div className="text-xs text-gray-500">
                            {location?.name} / 出勤: {formatTime(shift.clockIn)} (
                            {formatDuration(getElapsedMs(shift.clockIn))})
                          </div>
                        </div>
                        <button
                          onClick={() => handleClockOut(shift.id)}
                          className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-1.5 rounded-md transition-colors"
                        >
                          退勤
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 集計 */}
        {tab === "summary" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">勤務時間集計（本日）</h2>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">スタッフ</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">シフト数</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">合計勤務時間</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.staff.map((staff) => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const todayShifts = data.shifts.filter(
                      (s) => s.staffId === staff.id && new Date(s.clockIn) >= today
                    );
                    const totalMs = getTotalWorkedMs(staff.id);
                    return (
                      <tr key={staff.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-900">{staff.name}</td>
                        <td className="px-4 py-3 text-gray-600">{todayShifts.length}回</td>
                        <td className="px-4 py-3 font-medium text-indigo-600">
                          {totalMs > 0 ? formatDuration(totalMs) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <h2 className="text-lg font-semibold text-gray-800 pt-2">シフト履歴</h2>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              {data.shifts.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-8">履歴がありません</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">日付</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">スタッフ</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">場所</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">出勤</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">退勤</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">時間</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {[...data.shifts]
                      .sort(
                        (a, b) =>
                          new Date(b.clockIn).getTime() - new Date(a.clockIn).getTime()
                      )
                      .map((shift) => {
                        const ms = shift.clockOut
                          ? new Date(shift.clockOut).getTime() -
                            new Date(shift.clockIn).getTime()
                          : null;
                        return (
                          <tr key={shift.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-gray-500">
                              {formatDate(shift.clockIn)}
                            </td>
                            <td className="px-4 py-3 font-medium text-gray-900">
                              {getStaff(shift.staffId)?.name ?? "不明"}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {getLocation(shift.locationId)?.name ?? "不明"}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {formatTime(shift.clockIn)}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {shift.clockOut ? (
                                formatTime(shift.clockOut)
                              ) : (
                                <span className="text-green-600 font-medium">出勤中</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {ms != null ? formatDuration(ms) : "—"}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* 設定 */}
        {tab === "settings" && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">スタッフ管理</h2>
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="スタッフ名"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addStaff()}
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={addStaff}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
                >
                  追加
                </button>
              </div>
              <ul className="space-y-2">
                {data.staff.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between bg-gray-50 rounded-md px-4 py-2"
                  >
                    <span className="text-sm text-gray-800">{s.name}</span>
                    <button
                      onClick={() => removeStaff(s.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-medium"
                    >
                      削除
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">場所・ポジション管理</h2>
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="場所・ポジション名"
                  value={newLocationName}
                  onChange={(e) => setNewLocationName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addLocation()}
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={addLocation}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
                >
                  追加
                </button>
              </div>
              <ul className="space-y-2">
                {data.locations.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center justify-between bg-gray-50 rounded-md px-4 py-2"
                  >
                    <span className="text-sm text-gray-800">{l.name}</span>
                    <button
                      onClick={() => removeLocation(l.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-medium"
                    >
                      削除
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-lg border border-red-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-red-700 mb-2">データリセット</h2>
              <p className="text-sm text-gray-500 mb-4">
                全シフト履歴を削除します。スタッフ・場所は保持されます。
              </p>
              <button
                onClick={() => {
                  if (confirm("全シフト履歴を削除しますか？この操作は取り消せません。")) {
                    update({ ...data, shifts: [] });
                  }
                }}
                className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
              >
                シフト履歴をリセット
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
