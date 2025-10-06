import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'
import { config } from '../config'
import * as Rx from 'rxjs';
import * as Nm from 'nmea-0183';
import { Geolocation } from '@ionic-native/geolocation';
import { NmeaService } from './nmea.service';

@Injectable()
export class PositionService {

  public ggaArray : Array<string>= ['']
  public gllArray : Array<string>= ['']
  public grsArray : Array<string>= ['']
  public gsaArray : Array<string>= ['']
  public gstArray : Array<string>= ['']
  public gsvArray : Array<string>= ['']
  public rmcArray : Array<string>= ['']
  public zdaArray : Array<string>= ['']
  public position: Rx.BehaviorSubject<Array<number>>  = new Rx.BehaviorSubject([-1000, -1000])
  private isGpsOn: boolean = false
  private pluginReaderInterval: any = null

  constructor(private geolocation: Geolocation, private ns: NmeaService)
  {
    this.position.subscribe((val) => {  })
  }

  /**
   * Start GPS observer
   */
  async startGps() : Promise<AsyncResponse>{
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.isGpsOn = true
        this.ns.startNmea(['NMEA']).then(result => {
          return resolve({success: true, data: {}, message: ''})
        }).catch(err => { return resolve({success: false, data: {}, message: err}) });
      } catch (ex) {
        //TODO: Log service integration
        console.error('position.service/StartGps error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
   * Stop GPS observer
   */
  async stopGps() : Promise<AsyncResponse>{
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.isGpsOn = false
        clearInterval(this.pluginReaderInterval)
        this.ns.stopNmea(['NMEA']).then(result => {
          this.ggaArray = []
          return resolve({success: true, data: {}, message: ''})
        }).catch(err => { return resolve({success: false, data: {}, message: err}) });
      } catch (ex) {
        //TODO: Log service integration
        console.error('position.service/stopGps error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  async getGps() : Promise<AsyncResponse>{
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
         this.pluginReaderInterval = setInterval(() => {
          if (this.isGpsOn) {
            this.ns.getNmeaGga(['GNGGA']).then(result => {
              //this.ggaArray.push( result )
              //if(this.ggaArray.length == 10) this.ggaArray.shift()
              //console.log('Nmea arr:', this.ggaArray[this.ggaArray.length-1] )
              //let parsedGga = Nm.parse(this.ggaArray[this.ggaArray.length-1])
              //let ggaArr = this.ggaArray[this.ggaArray.length-1].split(',')
              /*
              let lat1 = Number(nmeaArr[2].toString().slice(0,2))
              let lat2 = Number(nmeaArr[2].toString().slice(2,  nmeaArr[2].toString().length))/60
              let lon1 = Number(nmeaArr[4].toString().slice(0,3))
              let lon2 = Number(nmeaArr[4].toString().slice(3,  nmeaArr[4].toString().length))/60
              let lat = lat1+ lat2
              let lon = lon1+ lon2
              console.log('Nmea pos:', result, nmeaArr[2], nmeaArr[4],lat,lon)*/
              //let lon = this.parseLongitude(ggaArr[4].toString(),ggaArr[5].toString())
              //let lat = this.parseLatitude(ggaArr[2].toString(),ggaArr[3].toString())
              this.position.next([19.0429374, 47.454771])
              return resolve({success: true, data: {}, message: ''})
            }).catch(err => { return resolve({success: false, data: {}, message: err}) });

            this.ns.getNmeaGll(['GNGLL']).then(result => {
              this.gllArray.push( result )
              if(this.gllArray.length == 10) this.gllArray.shift()
              let gllArr = this.gllArray[this.gllArray.length-1].split(',')
              //console.log('Nmea gll:', this.gllArray[this.gllArray.length-1] )
              return resolve({success: true, data: {}, message: ''})
            }).catch(err => { return resolve({success: false, data: {}, message: err}) });

            this.ns.getNmeaGrs(['GNGRS']).then(result => {
              this.grsArray.push( result )
              if(this.grsArray.length == 10) this.grsArray.shift()
              let grsArr = this.grsArray[this.grsArray.length-1].split(',')
              //console.log('Nmea grs:', this.grsArray[this.grsArray.length-1] )
              return resolve({success: true, data: {}, message: ''})
            }).catch(err => { return resolve({success: false, data: {}, message: err}) });

            this.ns.getNmeaGrs(['GNGSA']).then(result => {
              this.gsaArray.push( result )
              if(this.gsaArray.length == 10) this.gsaArray.shift()
              let gsaArr = this.gsaArray[this.gsaArray.length-1].split(',')
              //console.log('Nmea gsa:', this.gsaArray[this.gsaArray.length-1] )
              return resolve({success: true, data: {}, message: ''})
            }).catch(err => { return resolve({success: false, data: {}, message: err}) });

            this.ns.getNmeaGst(['GNGST']).then(result => {
              this.gstArray.push( result )
              if(this.gstArray.length == 10) this.gstArray.shift()
              let gstArr = this.gstArray[this.gstArray.length-1].split(',')
              //console.log('Nmea gst:', this.gstArray[this.gstArray.length-1] )
              return resolve({success: true, data: {}, message: ''})
            }).catch(err => { return resolve({success: false, data: {}, message: err}) });

            this.ns.getNmeaGsv(['GNGSV']).then(result => {
              this.gsvArray.push( result )
              if(this.gsvArray.length == 10) this.gsvArray.shift()
              let gsvArr = this.gsvArray[this.gsvArray.length-1].split(',')
              //console.log('Nmea gsv:', this.gsvArray[this.gsvArray.length-1] )
              return resolve({success: true, data: {}, message: ''})
            }).catch(err => { return resolve({success: false, data: {}, message: err}) });

            this.ns.getNmeaRmc(['GNRMC']).then(result => {
              this.rmcArray.push( result )
              if(this.rmcArray.length == 10) this.rmcArray.shift()
              let rmcArr = this.rmcArray[this.rmcArray.length-1].split(',')
              return resolve({success: true, data: {}, message: ''})
            }).catch(err => { return resolve({success: false, data: {}, message: err}) });

            this.ns.getNmeaZda(['GNZDA']).then(result => {
              this.zdaArray.push( result )
              if(this.zdaArray.length == 10) this.zdaArray.shift()
              let zdaArr = this.zdaArray[this.zdaArray.length-1].split(',')
              //console.log('Nmea zda:', this.zdaArray[this.zdaArray.length-1] )
              return resolve({success: true, data: {}, message: ''})
            }).catch(err => { return resolve({success: false, data: {}, message: err}) });
          }
        }, 500)
      } catch (ex) {
        //TODO: Log service integration
        console.error('position.service/getGps error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  getPosition()
  {
    return this.position.value
  }

  /**
   * @param latitude (Szelessegi fok)
   * @param directionOfLatitude (Szelesseg iranya)
   */
  parseLatitude(latitude: any, directionOfLatitude: any) : any {
    let h = (directionOfLatitude === 'N') ? 1.0 : -1.0
    let a, dg, mn
    a = latitude.split('.')
    if(a[0].length === 4) {
        dg = latitude.substring(0, 2)
        mn = latitude.substring(2)
    } else if(a[0].length === 3) {
        dg = latitude.substring(0, 1)
        mn = latitude.substring(1)
    } else {
        dg = '0'
        mn = latitude
    }
    return ((parseFloat(dg) + (parseFloat(mn) / 60.0)) * h).toFixed(8)
  };

  /**
   * @param longitude (Hosszusagi fok)
   * @param directionOfLongitude (Hosszusag iranya)
   */
  parseLongitude(longitude: any, directionOfLongitude: any) : any {
    let h = (directionOfLongitude === 'E') ? 1.0 : -1.0
    let a, dg, mn
    a = longitude.split('.')
    if(a[0].length === 5) {
        dg = longitude.substring(0, 3)
        mn = longitude.substring(3)
    } else if(a[0].length === 4) {
        dg = longitude.substring(0, 2)
        mn = longitude.substring(2)
    } else if(a[0].length === 3) {
        dg = longitude.substring(0, 1)
        mn = longitude.substring(1)
    } else {
        dg = '0'
        mn = longitude
    }
    return ((parseFloat(dg) + (parseFloat(mn) / 60.0)) * h).toFixed(8)
  }

}
