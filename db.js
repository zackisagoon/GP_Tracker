let db;

const dbReady = new Promise((resolve, reject) => {
  const request = indexedDB.open("GoPostalDB", 1); // (name, version)

  request.onupgradeneeded = (event) => {
    const database = event.target.result;

    if (!database.objectStoreNames.contains("days")) {
      database.createObjectStore("days", { keyPath: "date" });
    }
  };

  request.onsuccess = (event) => {
    db = event.target.result;
    resolve(db);
  };

  request.onerror = (event) => {
    console.error("IndexedDB failed to open:", event.target.error);
    reject(event.target.error);
  };
});

async function saveDay(date, counts) {
  await dbReady;

  return new Promise((resolve, reject) => {
    const tx = db.transaction("days", "readwrite");
    const store = tx.objectStore("days");

    const request = store.put({ date, counts });

    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e.target.error);
  });
}

async function loadDay(date) {
  await dbReady;

  return new Promise((resolve, reject) => {
    const tx = db.transaction("days", "readonly");
    const store = tx.objectStore("days");

    const request = store.get(date);

    request.onsuccess = (e) => {
      const record = e.target.result;
      resolve(record ? record.counts : null);
    };

    request.onerror = (e) => reject(e.target.error);
  });
}

async function loadDateRange(startDate, endDate) {
  await dbReady;

  return new Promise((resolve, reject) => {
    const tx    = db.transaction("days", "readonly");
    const store = tx.objectStore("days");

    const range   = IDBKeyRange.bound(startDate, endDate);
    const records = [];

    const request = store.openCursor(range);

    request.onsuccess = (e) => {
      const cursor = e.target.result;

      if (cursor) {
        records.push(cursor.value);
        cursor.continue();
      } else {
        resolve(records);
      }
    };

    request.onerror = (e) => reject(e.target.error);
  });
}