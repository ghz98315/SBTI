import { TestRecord } from '../types';

class MockWeChatCloudDatabase {
  private getStorage(): TestRecord[] {
    const raw = localStorage.getItem('sbti_cloud_db_history');
    if (!raw) {
      // Set some initial mock records to make the app look mature and populated with data
      const initial: TestRecord[] = [
        {
          id: 'mock-rec-1',
          timestamp: Date.now() - 3600000 * 24 * 3, // 3 days ago
          answers: {},
          resultCode: '9sp',
          scores: { types: { 9: 6 }, instincts: { sp: 5, so: 2, sx: 1 } }
        },
        {
          id: 'mock-rec-2',
          timestamp: Date.now() - 3600000 * 5, // 5 hours ago
          answers: {},
          resultCode: '3so',
          scores: { types: { 3: 5 }, instincts: { sp: 1, so: 6, sx: 2 } }
        },
        {
          id: 'mock-rec-3',
          timestamp: Date.now() - 3600000 * 0.5, // 30 mins ago
          answers: {},
          resultCode: '4sx',
          scores: { types: { 4: 7 }, instincts: { sp: 1, so: 2, sx: 6 } }
        }
      ];
      localStorage.setItem('sbti_cloud_db_history', JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  }

  private saveStorage(records: TestRecord[]) {
    localStorage.setItem('sbti_cloud_db_history', JSON.stringify(records));
  }

  // Simulating wx.cloud.database().collection('sbti_history')
  collection(name: string) {
    return {
      add: async (options: { data: Omit<TestRecord, 'id'> }) => {
        await new Promise((resolve) => setTimeout(resolve, 400)); // simulate network delay
        const records = this.getStorage();
        const newRecord: TestRecord = {
          ...options.data,
          id: 'rec-' + Math.random().toString(36).substr(2, 9)
        };
        records.unshift(newRecord);
        this.saveStorage(records);

        // Add to cloud logs
        this.triggerLog(`db.collection('${name}').add`, `SUCCESS - Document ID: ${newRecord.id}`);

        return {
          _id: newRecord.id,
          errMsg: 'collection.add:ok'
        };
      },
      get: async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const records = this.getStorage();
        this.triggerLog(`db.collection('${name}').get`, `SUCCESS - Loaded ${records.length} records`);
        return {
          data: records,
          errMsg: 'collection.get:ok'
        };
      },
      where: (query: { [key: string]: any }) => {
        return {
          get: async () => {
            await new Promise((resolve) => setTimeout(resolve, 300));
            let records = this.getStorage();
            if (query.resultCode) {
              records = records.filter(r => r.resultCode === query.resultCode);
            }
            this.triggerLog(`db.collection('${name}').where(${JSON.stringify(query)}).get`, `SUCCESS - Found ${records.length} matches`);
            return {
              data: records,
              errMsg: 'collection.get:ok'
            };
          }
        };
      },
      doc: (docId: string) => {
        return {
          remove: async () => {
            await new Promise((resolve) => setTimeout(resolve, 250));
            const records = this.getStorage();
            const filtered = records.filter(r => r.id !== docId);
            this.saveStorage(filtered);
            this.triggerLog(`db.collection('${name}').doc('${docId}').remove`, `SUCCESS`);
            return {
              stats: { removed: 1 },
              errMsg: 'document.remove:ok'
            };
          }
        };
      }
    };
  }

  private triggerLog(action: string, detail: string) {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('sbti_cloud_log', {
        detail: { action, detail, timestamp: Date.now() }
      });
      window.dispatchEvent(event);
    }
  }
}

class MockWeChatCloud {
  private initialized = false;
  envId = 'sbti-prod-5g8w';

  init(options?: { env?: string }) {
    this.initialized = true;
    if (options?.env) {
      this.envId = options.env;
    }
    this.triggerLog('wx.cloud.init', `CONNECTED TO ENV: [${this.envId}]`);
  }

  database() {
    if (!this.initialized) {
      this.init();
    }
    return new MockWeChatCloudDatabase();
  }

  // Simulating wx.cloud.callFunction()
  async callFunction(options: { name: string; data?: any }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const db = this.database();

    this.triggerLog(`wx.cloud.callFunction('${options.name}')`, `CALL DATA: ${JSON.stringify(options.data)}`);

    if (options.name === 'getLeaderboardStats') {
      const dbInstance = db.collection('sbti_history');
      const { data } = await dbInstance.get();

      // Gather types tallies to show in Leaderboard
      const distribution: { [code: string]: number } = {};
      data.forEach((r) => {
        distribution[r.resultCode] = (distribution[r.resultCode] || 0) + 1;
      });

      // Add standard baseline distribution so all 27 cards have some mock numbers
      const baseline: { [code: string]: number } = {
        "1sp": 142, "1so": 98, "1sx": 64,
        "2sp": 178, "2so": 240, "2sx": 115,
        "3sp": 310, "3so": 412, "3sx": 185,
        "4sp": 125, "4so": 167, "4sx": 210,
        "5sp": 389, "5so": 145, "5sx": 118,
        "6sp": 420, "6so": 275, "6sx": 154,
        "7sp": 298, "7so": 195, "7sx": 312,
        "8sp": 134, "8so": 204, "8sx": 167,
        "9sp": 530, "9so": 341, "9sx": 248
      };

      // Merge real counts with baseline
      Object.keys(baseline).forEach((code) => {
        baseline[code] += (distribution[code] || 0);
      });

      this.triggerLog(`wx.cloud.callFunction('${options.name}')`, `RETURN - Aggregation compiled for 27 types`);

      return {
        result: {
          distribution: baseline,
          totalCount: Object.values(baseline).reduce((a, b) => a + b, 0),
          errMsg: 'callFunction:ok'
        }
      };
    }

    return {
      result: {
        success: true
      }
    };
  }

  private triggerLog(action: string, detail: string) {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('sbti_cloud_log', {
        detail: { action, detail, timestamp: Date.now() }
      });
      window.dispatchEvent(event);
    }
  }
}

export const cloud = new MockWeChatCloud();
