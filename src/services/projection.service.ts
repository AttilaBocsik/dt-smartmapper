import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'
import { config } from '../config'
//const proj4 = require('proj4')
import proj4 from 'proj4'
@Injectable()
export class ProjectionService {

  private eov = "+title=Hungarian EOV EPSG:23700 +proj=somerc +lat_0=47.14439372222222 +lon_0=19.04857177777778 +x_0=650000 +y_0=200000 +ellps=GRS67 +datum=HD72 +towgs84=57.01,-69.97,-9.29 +units=m +no_defs"
  private wgs84 = "+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs ";
  private webMercator = "+proj=merc +a=6378137 +b=6378137 +lat_ts=0.0 +lon_0=0.0 +x_0=0.0 +y_0=0 +k=1.0 +units=m +nadgrids=@null +wktext  +no_defs"

  constructor() {

  }

  public wgsToWebMercator(coords: [number, number])
  {
    return proj4(this.webMercator, coords)
  }

  public wgsToEOV(coords: [number, number])
  {
    return proj4(this.eov, coords)
  }

  public translateEpsgToName(epsg:string)
  {
    if(epsg == 'EPSG:4326') return 'WGS84'
    if(epsg == 'EPSG:3857') return 'WebMercator'
    if(epsg == 'EPSG:23700') return 'EOV'
  }

  public webMercatorToWgs(coords: [number, number])
  {
    return proj4(this.webMercator, this.wgs84, coords)  
  }

  public EOVToWgs(coords: [number, number])
  {
    return proj4(this.eov, this.wgs84, coords)
  }

  public isCoordinateValid(projection:string, coords:[any,any])
  {
    if(!coords[0].toString().match( /^(\d+\.?\d*|\.\d+)$/ ) || !coords[1].toString().match( /^(\d+\.?\d*|\.\d+)$/ )) return false

    coords[0] = Number(coords[0])
    coords[1] = Number(coords[1])

    if(projection == 'EPSG:4326') {
      if(coords[0] < 0 || coords[0] > 180) return false
      if(coords[1] < 0 || coords[1] > 180) return false
    }

    if(projection == 'EPSG:3857') {
      if(coords[0] < -20026376.39 || coords[0] > 20048966.10) return false
      if(coords[1] < -20026376.39 || coords[1] > 20048966.10) return false
    }

    if(projection == 'EPSG:23700') {
      if(coords[1] < 52597.3726 || coords[1] > 368889.2583) return false
      if(coords[0] < 422251.0071 || coords[0] > 950242.2793) return false
    }

    return true
  }
}
