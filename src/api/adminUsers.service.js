import api from "./axios";

const customersPath = "/administrations/v1/customers/";
const ridersPath = "/administrations/v1/riders/";

const recordPath = (collection, id) => `${collection}${encodeURIComponent(id)}/`;

const get = async (path, params) => {
  const { data } = await api.get(path, { params });
  return data;
};

const post = async (path, body) => {
  const { data } = await api.post(path, body);
  return data;
};

export const listAdminCustomers = ({ isActive, page, pageSize } = {}) =>
  get(customersPath, { is_active: isActive, page, page_size: pageSize });

export const fetchAdminCustomer = (id) => get(recordPath(customersPath, id));

export const suspendAdminCustomer = (id) => post(`${recordPath(customersPath, id)}suspend/`);

export const reactivateAdminCustomer = (id) => post(`${recordPath(customersPath, id)}reactivate/`);

export const listAdminRiders = ({ approvalStatus, isActive, search, page, pageSize } = {}) =>
  get(ridersPath, { approval_status: approvalStatus, is_active: isActive, search, page, pageSize });

export const fetchAdminRider = (id) => get(recordPath(ridersPath, id));

export const fetchAdminRiderVerificationStatus = (id) =>
  get(`${recordPath(ridersPath, id)}verification-status/`);

export const approveAdminRider = (id) =>
  post(`/administrations/approve/rider/${encodeURIComponent(id)}`);

export const rejectAdminRider = async (id, reason) => {
  const trimmedReason = reason?.trim();
  if (!trimmedReason) throw new Error("A rejection reason is required.");
  return post(`${recordPath(ridersPath, id)}reject/`, { reason: trimmedReason });
};

export const suspendAdminRider = (id) => post(`${recordPath(ridersPath, id)}suspend/`);

export const reactivateAdminRider = (id) => post(`${recordPath(ridersPath, id)}reactivate/`);
