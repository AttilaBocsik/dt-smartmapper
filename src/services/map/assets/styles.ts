import * as ol from 'openlayers'

const lineWidth = 2


export const positionStyle = {
  'Point': new ol.style.Style({
    image: new ol.style.Circle({
      radius: 3,
      fill: null,
      stroke: new ol.style.Stroke({ color: 'orange', width: 2 }),
      text: new ol.style.Text({
        font: '12px Calibri,sans-serif',
        fill: new ol.style.Fill({ color: 'orange' }),
        stroke: new ol.style.Stroke({
          color: '#fff', width: 2
        })
      })
    })
  })
}

export const bufferStyle = {
  'Point': new ol.style.Style({
    image: new ol.style.Circle({
      radius: 3,
      fill: null,
      stroke: new ol.style.Stroke({ color: 'magenta', width: 2 })
    })
  }),
  'Polygon': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'yellow',
      lineDash: [2],
      width: 2
    }),
  }),
  'LineString': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'red',
      width: 2
    })
  }),
}

export const modificationStyle = {
  'Point': new ol.style.Style({
    image: new ol.style.Circle({
      radius: 15,
      fill: null,
      stroke: new ol.style.Stroke({ color: 'blue', width: 3})
    })
  }),
  'Polygon': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'black',
      lineDash: [1],
      width: 1
    }),
  }),
  'LineString': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'black',
      width: 1
    })
  }),
}

export const navigationStyle = {
  'Point': new ol.style.Style({
    image: new ol.style.Circle({
      radius: 3,
      fill: null,
      stroke: new ol.style.Stroke({ color: 'magenta', width: 2 })
    })
  }),
  'Polygon': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'red',
      lineDash: [2],
      width: 2
    }),
  }),
  'LineString': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'red',
      width: 2
    })
  }),
}

export const selectStyle = {
  'Point': new ol.style.Style({
    image: new ol.style.Circle({
      radius: 8,
      fill: null,
      stroke: new ol.style.Stroke({ color: 'pink', width: 2 }),
      text: new ol.style.Text({
        font: '12px Calibri,sans-serif',
        fill: new ol.style.Fill({ color: '#000' }),
        stroke: new ol.style.Stroke({
          color: '#fff', width: 2
        }),
        text: 'probaTextPoint'
      })
    })
  }),
  'LineString': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'pink',
      width: lineWidth
    }),
    text: new ol.style.Text({
      font: '12px Calibri,sans-serif',
      fill: new ol.style.Fill({ color: '#000' }),
      stroke: new ol.style.Stroke({
        color: '#fff', width: 2
      }),
      text: 'probaTextLinestr'
    })
  }),
  'MultiLineString': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'pink',
      width: 1
    })
  }),
  'MultiPoint': new ol.style.Style({
    image: new ol.style.Circle({
      radius: 8,
      fill: null,
      stroke: new ol.style.Stroke({ color: 'pink', width: 2 })
    })
  }),
  'MultiPolygon': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'pink',
      width: 1
    }),
    fill: new ol.style.Fill({
      color: 'rgba(255, 255, 0, 0.1)'
    })
  }),
  'Polygon': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'pink',
      lineDash: [4],
      width: lineWidth
    }),
    fill: new ol.style.Fill({
      color: 'rgba(0, 0, 255, 0.1)'
    }),
    text: new ol.style.Text({
      font: '12px Calibri,sans-serif',
      fill: new ol.style.Fill({ color: '#000' }),
      stroke: new ol.style.Stroke({
        color: '#fff', width: 2
      }),
      text: 'probaTextPoly'
    })
  }),
  'GeometryCollection': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'magenta',
      width: 2
    }),
    fill: new ol.style.Fill({
      color: 'pink'
    }),
    image: new ol.style.Circle({
      radius: 10,
      fill: null,
      stroke: new ol.style.Stroke({
        color: 'pink'
      })
    })
  }),
  'Circle': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'pink',
      width: 2
    }),
    fill: new ol.style.Fill({
      color: 'rgba(255,0,0,0.2)'
    })
  })
}

export const basicStyle = {
  'Point': new ol.style.Style({
    image: new ol.style.Circle({
      radius: 8,
      fill: null,
      stroke: new ol.style.Stroke({ color: 'red', width: 2 }),
      text: new ol.style.Text({
        font: '12px Calibri,sans-serif',
        fill: new ol.style.Fill({ color: '#000' }),
        stroke: new ol.style.Stroke({
          color: '#fff', width: 2
        }),
        text: 'probaTextPoint'
      })
    })
  }),
  'LineString': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'green',
      width: lineWidth
    }),
    text: new ol.style.Text({
      font: '12px Calibri,sans-serif',
      fill: new ol.style.Fill({ color: '#000' }),
      stroke: new ol.style.Stroke({
        color: '#fff', width:  2
      }),
      text: 'probaTextLinestr'
    })
  }),
  'MultiLineString': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'green',
      width: 1
    })
  }),
  'MultiPoint': new ol.style.Style({
    image: new ol.style.Circle({
      radius: 8,
      fill: null,
      stroke: new ol.style.Stroke({ color: 'red', width: 2 })
    })
  }),
  'MultiPolygon': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'yellow',
      width: 1
    }),
    fill: new ol.style.Fill({
      color: 'rgba(255, 255, 0, 0.1)'
    })
  }),
  'Polygon': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'blue',
      lineDash: [1],
      width: lineWidth
    }),
    fill: new ol.style.Fill({
      color: 'rgba(0, 0, 255, 0.1)'
    }),
    text: new ol.style.Text({
      font: '12px Calibri,sans-serif',
      fill: new ol.style.Fill({ color: '#000' }),
      stroke: new ol.style.Stroke({
        color: '#fff', width: 2
      }),
      text: 'probaTextPoly'
    })
  }),
  'GeometryCollection': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'magenta',
      width: 2
    }),
    fill: new ol.style.Fill({
      color: 'magenta'
    }),
    image: new ol.style.Circle({
      radius: 10,
      fill: null,
      stroke: new ol.style.Stroke({
        color: 'magenta'
      })
    })
  }),
  'Circle': new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: 'magenta',
      width: 2
    }),
    fill: new ol.style.Fill({
      color: 'rgba(255,0,0,0.2)'
    }),
    text: new ol.style.Text({
      font: '12px Calibri,sans-serif',
      fill: new ol.style.Fill({ color: 'orange' }),
      stroke: new ol.style.Stroke({
        color: '#fff', width: 2
      }),
      text: 'probaTextPoint'
    })
  })
}
