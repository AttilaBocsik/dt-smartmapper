import * as uuid from 'uuid'

export let geoJsonToModify : any = {
  type:"FeatureCollection",
  features: [
    {
      "type": "Feature",
      "properties": {
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              53.0859375,
              31.653381399664
            ],
            [
              63.28125,
              33.43144133557529
            ],
            [
              66.796875,
              46.07323062540835
            ],
            [
              56.6015625,
              40.17887331434696
            ],
            [
              53.0859375,
              31.653381399664
            ]
          ]
        ]
      }
    }
  ]
}

/*
export const testGeoJson :any = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": {
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              21.796875,
              54.97761367069628
            ],
            [
              43.2421875,
              27.994401411046148
            ],
            [
              46.05468749999999,
              50.28933925329178
            ],
            [
              37.96875,
              65.36683689226321
            ],
            [
              21.796875,
              54.97761367069628
            ]
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              53.0859375,
              31.653381399664
            ],
            [
              63.28125,
              33.43144133557529
            ],
            [
              66.796875,
              46.07323062540835
            ],
            [
              56.6015625,
              40.17887331434696
            ],
            [
              53.0859375,
              31.653381399664
            ]
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              15.8203125,
              11.523087506868514
            ],
            [
              18.28125,
              5.965753671065536
            ],
            [
              25.3125,
              11.178401873711785
            ],
            [
              26.71875,
              22.59372606392931
            ],
            [
              15.1171875,
              28.92163128242129
            ],
            [
              15.8203125,
              11.523087506868514
            ]
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              2.109375,
              48.922499263758255
            ],
            [
              2.109375,
              49.15296965617042
            ],
            [
              2.109375,
              49.15296965617042
            ],
            [
              2.109375,
              48.922499263758255
            ]
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              -0.703125,
              45.089035564831036
            ],
            [
              -2.4609375,
              36.03133177633187
            ],
            [
              26.71875,
              34.88593094075317
            ],
            [
              18.28125,
              52.26815737376817
            ],
            [
              7.734374999999999,
              55.57834467218206
            ],
            [
              6.328125,
              41.50857729743935
            ],
            [
              -0.703125,
              45.089035564831036
            ]
          ]
        ]
      }
    }
  ]
}*/

export const testGeoJson :any = {
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": {
        'initClientId': uuid(),
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              21.796875,
              54.97761367069628
            ],
            [
              43.2421875,
              27.994401411046148
            ],
            [
              46.05468749999999,
              50.28933925329178
            ],
            [
              37.96875,
              65.36683689226321
            ],
            [
              21.796875,
              54.97761367069628
            ]
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        'initClientId': uuid(),
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              53.0859375,
              31.653381399664
            ],
            [
              63.28125,
              33.43144133557529
            ],
            [
              66.796875,
              46.07323062540835
            ],
            [
              56.6015625,
              40.17887331434696
            ],
            [
              53.0859375,
              31.653381399664
            ]
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        'initClientId': uuid(),
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              15.8203125,
              11.523087506868514
            ],
            [
              18.28125,
              5.965753671065536
            ],
            [
              25.3125,
              11.178401873711785
            ],
            [
              26.71875,
              22.59372606392931
            ],
            [
              15.1171875,
              28.92163128242129
            ],
            [
              15.8203125,
              11.523087506868514
            ]
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        'initClientId': uuid(),
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              2.109375,
              48.922499263758255
            ],
            [
              2.109375,
              49.15296965617042
            ],
            [
              2.109375,
              49.15296965617042
            ],
            [
              2.109375,
              48.922499263758255
            ]
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        'initClientId': uuid(),
        "attributes": [
          {
            value: 'ertek',
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
          },
          {
            value: 10,
            schemaFieldUuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
          }
        ]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              -0.703125,
              45.089035564831036
            ],
            [
              -2.4609375,
              36.03133177633187
            ],
            [
              26.71875,
              34.88593094075317
            ],
            [
              18.28125,
              52.26815737376817
            ],
            [
              7.734374999999999,
              55.57834467218206
            ],
            [
              6.328125,
              41.50857729743935
            ],
            [
              -0.703125,
              45.089035564831036
            ]
          ]
        ]
      }
    }
  ]
}
