const listeners = new Set();
const status = {
  connection: "disconnected",
  save: "saved"
};

export function getAdminStatus() {
  return { ...status };
}

export function setConnectionStatus(connection) {
  status.connection = connection;
  notify();
}

export function setSaveStatus(save) {
  status.save = save;
  notify();
}

export function subscribeAdminStatus(listener) {
  listeners.add(listener);
  listener(getAdminStatus());
  return () => listeners.delete(listener);
}

function notify() {
  const current = getAdminStatus();
  listeners.forEach(listener => listener(current));
}
