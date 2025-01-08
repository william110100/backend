import { getDetail, getList } from './master';

export const getDailyLogs = ({
  start_date, end_date, page, limit
}) => getList({
  url: '/daily-logs',
  start_date,
  end_date,
  page,
  limit
});

export const detailDailyLog = async (id) => getDetail({url: '/daily-logs', id});
