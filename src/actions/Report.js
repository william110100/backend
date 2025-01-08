import axios from '../util/Api';
import {getDetail, getList} from './master';

export const getReports = ({
  type, status, page, limit
}) => getList({
  url: '/report/list', type, status, page, limit
});

export const getReportDetail = async ({ report_id }) => getDetail({
  url: '/report', id: report_id
});

export const updateReport = async (id, payload) => {
  try {
    const { data: response } = await axios.put(`/report/${id}`, payload);
    if (response.status) {
      return response.data;
    }
    console.error(response.message);
    return null;

  } catch (error) {
    console.error('Error****:', error.message);
    return null;
  }
};
