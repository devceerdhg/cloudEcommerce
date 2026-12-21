import { getWebStatsReport } from '../services/webStats.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getWebStats = asyncHandler(async (req, res) => {
  const {
    range = '24h',
    groupBy = 'none',
    status = '',
    method = '',
    device = '',
    country = '',
    path = '',
  } = req.query;

  const allowedRanges = ['1h', '24h', '7d', '30d'];
  const allowedGroups = ['none', 'status', 'method', 'device', 'country'];

  const data = await getWebStatsReport({
    range: allowedRanges.includes(range) ? range : '24h',
    groupBy: allowedGroups.includes(groupBy) ? groupBy : 'none',
    filter: {
      status: ['2xx', '3xx', '4xx', '5xx'].includes(status) ? status : '',
      method: method ? String(method).toUpperCase().slice(0, 10) : '',
      device: device ? String(device).slice(0, 20) : '',
      country: country ? String(country).toUpperCase().slice(0, 6) : '',
      path: path ? String(path).slice(0, 60) : '',
    },
  });

  return res.status(200).json(new ApiResponse(200, data, 'Web statistics loaded'));
});
