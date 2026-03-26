import React, { useMemo, useState } from 'react';
import { Calculator, Loader2 } from 'lucide-react';
import Button from '../components/Button';

interface BreakdownItem {
  name: string;
  value: number;
}

interface PredictionResult {
  predicted_cost: number;
  base_cost: number;
  cost_before_labor: number;
  plan_drawing_cost: number;
  land_leveling_cost: number;
  labor_cost: number;
  labor_rate: number;
  built_up_area: number;
  timeline: string;
  timeline_months_min: number;
  timeline_months_max: number;
  timeline_string: string;
  bedroom_count: number;
  living_room_count: number;
  guest_room_count: number;
  other_room_count: number;
  room_count: number;
  windows_per_room: number;
  window_count: number;
  door_count: number;
  woodwork_tier: string;
  breakdown_items: BreakdownItem[];
  selected_options: {
    roofing_type: string;
    flooring_type: string;
    wall_type: string;
    site_access: string;
    land_condition: string;
    water_tank_size: string;
    electrical_level: string;
    plumbing_level: string;
  };
}

interface EstimatorForm {
  area: string;
  floors: string;
  foundation: string;
  quality: string;
  land_condition: string;
  site_access: string;
  wall_type: string;
  roofing_type: string;
  flooring_type: string;
  water_tank_size: string;
  bedroom_count: string;
  living_room_count: string;
  guest_room_count: string;
  other_room_count: string;
  windows_per_room: string;
  woodwork_tier: string;
  electrical_level: string;
  plumbing_level: string;
  cement_brand_tier: string;
  steel_brand_tier: string;
  electrical_brand_tier: string;
  plumbing_brand_tier: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

const initialForm: EstimatorForm = {
  area: '1200',
  floors: '1',
  foundation: '1',
  quality: '1',
  land_condition: 'stable',
  site_access: 'easy_vehicle',
  wall_type: 'cement_blocks',
  roofing_type: 'rcc_slab',
  flooring_type: 'tiles',
  water_tank_size: '1000',
  bedroom_count: '2',
  living_room_count: '1',
  guest_room_count: '1',
  other_room_count: '0',
  windows_per_room: '2',
  woodwork_tier: 'standard',
  electrical_level: 'standard',
  plumbing_level: 'standard',
  cement_brand_tier: 'midrange',
  steel_brand_tier: 'midrange',
  electrical_brand_tier: 'midrange',
  plumbing_brand_tier: 'midrange',
};

function toPayload(form: EstimatorForm) {
  return {
    ...form,
    area: Number(form.area),
    floors: Number(form.floors),
    foundation: Number(form.foundation),
    quality: Number(form.quality),
    bedroom_count: Number(form.bedroom_count),
    living_room_count: Number(form.living_room_count),
    guest_room_count: Number(form.guest_room_count),
    other_room_count: Number(form.other_room_count),
    windows_per_room: Number(form.windows_per_room),
  };
}

export default function Estimator() {
  const [form, setForm] = useState<EstimatorForm>(initialForm);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const moneyFormatter = useMemo(
    () =>
      new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }),
    []
  );

  const handleChange = (key: keyof EstimatorForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/estimator/predict/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(toPayload(form)),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to estimate construction cost.');
      }

      setResult(data as PredictionResult);
    } catch (submitError) {
      setResult(null);
      setError(submitError instanceof Error ? submitError.message : 'Unexpected error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">AI Cost Estimator</h1>
          <p className="text-sm text-gray-500 mt-1">
            Estimate project cost using the integrated construction ML model.
          </p>
        </div>
        <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
          <Calculator className="w-6 h-6" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Basic Building Inputs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Area (sq ft)</label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={form.area}
                onChange={(e) => handleChange('area', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Floors</label>
              <input
                type="number"
                min="1"
                value={form.floors}
                onChange={(e) => handleChange('floors', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Foundation Type</label>
              <select
                value={form.foundation}
                onChange={(e) => handleChange('foundation', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="0">Shallow</option>
                <option value="1">Footing</option>
                <option value="2">Pile / Blackstone Type</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Overall Quality</label>
              <select
                value={form.quality}
                onChange={(e) => handleChange('quality', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="0">Standard</option>
                <option value="1">Medium</option>
                <option value="2">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Land Stability / Leveling</label>
              <select
                value={form.land_condition}
                onChange={(e) => handleChange('land_condition', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="stable">Land is Stable (No Leveling)</option>
                <option value="needs_leveling">Land Needs Leveling</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Site Reachability</label>
              <select
                value={form.site_access}
                onChange={(e) => handleChange('site_access', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="easy_vehicle">Easy Vehicle Access</option>
                <option value="limited_vehicle">Limited Vehicle Access</option>
                <option value="hard_access">Hard Access</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Walls, Roof, and Rooms</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Wall Material</label>
              <select
                value={form.wall_type}
                onChange={(e) => handleChange('wall_type', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="cement_blocks">Blocks (Cement)</option>
                <option value="mud_bricks">Bricks (Mud)</option>
                <option value="laterite_stone">Laterite Stone</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Roofing Type</label>
              <select
                value={form.roofing_type}
                onChange={(e) => handleChange('roofing_type', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="rcc_slab">RCC Slab</option>
                <option value="gi_sheet">GI Sheet Structure</option>
                <option value="wood_tiles">Wood + Tile Structure</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Flooring Type</label>
              <select
                value={form.flooring_type}
                onChange={(e) => handleChange('flooring_type', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="cement_finish">Cement Finish</option>
                <option value="tiles">Tiles</option>
                <option value="marble">Marble</option>
                <option value="granite">Granite</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Water Tank Size</label>
              <select
                value={form.water_tank_size}
                onChange={(e) => handleChange('water_tank_size', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="1000">1000 Litres</option>
                <option value="2000">2000 Litres</option>
                <option value="5000">5000 Litres</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bedrooms</label>
              <input
                type="number"
                min="0"
                value={form.bedroom_count}
                onChange={(e) => handleChange('bedroom_count', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Living Rooms</label>
              <input
                type="number"
                min="0"
                value={form.living_room_count}
                onChange={(e) => handleChange('living_room_count', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Guest Rooms</label>
              <input
                type="number"
                min="0"
                value={form.guest_room_count}
                onChange={(e) => handleChange('guest_room_count', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Other Rooms</label>
              <input
                type="number"
                min="0"
                value={form.other_room_count}
                onChange={(e) => handleChange('other_room_count', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Windows Per Room</label>
              <select
                value={form.windows_per_room}
                onChange={(e) => handleChange('windows_per_room', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="1">1 Window / Room</option>
                <option value="2">2 Windows / Room</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Wood Works Quality</label>
              <select
                value={form.woodwork_tier}
                onChange={(e) => handleChange('woodwork_tier', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="economy">Economy</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Electrical and Plumbing</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Electrical Scope</label>
              <select
                value={form.electrical_level}
                onChange={(e) => handleChange('electrical_level', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="basic">Basic</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Plumbing Scope</label>
              <select
                value={form.plumbing_level}
                onChange={(e) => handleChange('plumbing_level', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="basic">Basic</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Brand Selection</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cement Brand Tier</label>
              <select
                value={form.cement_brand_tier}
                onChange={(e) => handleChange('cement_brand_tier', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="budget">Budget</option>
                <option value="midrange">Midrange</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Steel / TMT Brand Tier</label>
              <select
                value={form.steel_brand_tier}
                onChange={(e) => handleChange('steel_brand_tier', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="budget">Budget</option>
                <option value="midrange">Midrange</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Electrical Brand Tier</label>
              <select
                value={form.electrical_brand_tier}
                onChange={(e) => handleChange('electrical_brand_tier', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="budget">Budget</option>
                <option value="midrange">Midrange</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Plumbing Brand Tier</label>
              <select
                value={form.plumbing_brand_tier}
                onChange={(e) => handleChange('plumbing_brand_tier', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="budget">Budget</option>
                <option value="midrange">Midrange</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
            {error}
          </div>
        )}

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 inline mr-2 animate-spin" />
                Estimating...
              </>
            ) : (
              'Estimate Total Construction Cost'
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setForm(initialForm);
              setResult(null);
              setError(null);
            }}
          >
            Reset
          </Button>
        </div>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow-sm border-l-4 border-green-400 p-4">
              <p className="text-sm text-gray-600">Estimated Total Cost</p>
              <p className="text-2xl font-semibold text-gray-900 mt-1">
                {moneyFormatter.format(result.predicted_cost)}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border-l-4 border-blue-400 p-4">
              <p className="text-sm text-gray-600">ML Base Cost</p>
              <p className="text-2xl font-semibold text-gray-900 mt-1">
                {moneyFormatter.format(result.base_cost)}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border-l-4 border-orange-400 p-4">
              <p className="text-sm text-gray-600">Labor Cost</p>
              <p className="text-2xl font-semibold text-gray-900 mt-1">
                {moneyFormatter.format(result.labor_cost)}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border-l-4 border-purple-400 p-4">
              <p className="text-sm text-gray-600">Project Timeline</p>
              <p className="text-2xl font-semibold text-gray-900 mt-1">
                {result.timeline_months_min} - {result.timeline_months_max} months
              </p>
              <p className="text-xs text-gray-500 mt-1">{result.timeline_string}</p>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800">Cost Breakdown</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Component
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Cost (INR)
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {result.breakdown_items && result.breakdown_items.length > 0 ? (
                    result.breakdown_items.map((item) => (
                      <tr key={item.name} className="hover:bg-gray-50">
                        <td className="px-6 py-3 text-sm text-gray-700">{item.name}</td>
                        <td className="px-6 py-3 text-sm font-medium text-gray-900">
                          {moneyFormatter.format(item.value)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={2} className="px-6 py-4 text-center text-gray-500">
                        No breakdown items available
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg shadow-sm border border-purple-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Project Timeline</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg p-4 border border-purple-200">
                <p className="text-sm text-gray-600 mb-1">Minimum Duration</p>
                <p className="text-3xl font-bold text-purple-600">{result.timeline_months_min}</p>
                <p className="text-xs text-gray-500 mt-1">months</p>
              </div>
              <div className="bg-white rounded-lg p-4 border border-purple-200">
                <p className="text-sm text-gray-600 mb-1">Maximum Duration</p>
                <p className="text-3xl font-bold text-purple-600">{result.timeline_months_max}</p>
                <p className="text-xs text-gray-500 mt-1">months</p>
              </div>
              <div className="bg-white rounded-lg p-4 border border-purple-200">
                <p className="text-sm text-gray-600 mb-1">Expected Range</p>
                <p className="text-lg font-semibold text-purple-600">
                  {result.timeline_months_min}-{result.timeline_months_max} months
                </p>
                <p className="text-xs text-gray-500 mt-1">{result.timeline_string}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Selected Inputs</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Roofing</p>
                <p className="font-medium text-gray-800">{result.selected_options.roofing_type}</p>
              </div>
              <div>
                <p className="text-gray-500">Flooring</p>
                <p className="font-medium text-gray-800">{result.selected_options.flooring_type}</p>
              </div>
              <div>
                <p className="text-gray-500">Wall Material</p>
                <p className="font-medium text-gray-800">{result.selected_options.wall_type}</p>
              </div>
              <div>
                <p className="text-gray-500">Site Access</p>
                <p className="font-medium text-gray-800">{result.selected_options.site_access}</p>
              </div>
              <div>
                <p className="text-gray-500">Land Condition</p>
                <p className="font-medium text-gray-800">{result.selected_options.land_condition}</p>
              </div>
              <div>
                <p className="text-gray-500">Water Tank</p>
                <p className="font-medium text-gray-800">{result.selected_options.water_tank_size} L</p>
              </div>
              <div>
                <p className="text-gray-500">Electrical Scope</p>
                <p className="font-medium text-gray-800">{result.selected_options.electrical_level}</p>
              </div>
              <div>
                <p className="text-gray-500">Plumbing Scope</p>
                <p className="font-medium text-gray-800">{result.selected_options.plumbing_level}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
