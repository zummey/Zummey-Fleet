import api from "./axios";

const deliveriesPath = "/administrations/v1/deliveries/";

const recordPath = (deliveryId) => `${deliveriesPath}${encodeURIComponent(deliveryId)}/`;

const get = async (path, params) => {
  const { data } = await api.get(path, { params });
  return data;
};

const post = async (path, body) => {
  const { data } = await api.post(path, body);
  return data;
};

export const listAdminDeliveries = ({
  status,
  clientType,
  createdFrom,
  createdTo,
  page,
  pageSize,
} = {}) =>
  get(deliveriesPath, {
    status,
    client_type: clientType,
    created_from: createdFrom,
    created_to: createdTo,
    page,
    page_size: pageSize,
  });

export const fetchAdminDeliveriesSummary = ({ createdFrom, createdTo } = {}) =>
  get(`${deliveriesPath}status-summary/`, {
    created_from: createdFrom,
    created_to: createdTo,
  });

export const fetchAdminDelivery = (deliveryId) => get(recordPath(deliveryId));

export const fetchAdminDeliveryStatus = (deliveryId) =>
  get(`${recordPath(deliveryId)}status/`);

export const cancelAdminDelivery = (deliveryId, payload) =>
  post(`${recordPath(deliveryId)}cancel/`, payload);

