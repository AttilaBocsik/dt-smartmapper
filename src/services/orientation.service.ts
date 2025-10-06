import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'
import { config } from '../config'
import * as Rx from 'rxjs';
import { DeviceOrientation, DeviceOrientationCompassHeading } from '@ionic-native/device-orientation';

@Injectable()
export class OrientationService {

  public orientation: Rx.BehaviorSubject<number>  = new Rx.BehaviorSubject(0)
  private isCompassOn: boolean = false
  private orientationSubscription : any = null
  constructor(private deviceOrientation: DeviceOrientation)
  {

  }

  /**
   * Start Compass
   */
  async startCompass() : Promise<AsyncResponse>{
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        /*
        this.deviceOrientation.getCurrentHeading().then(
          (data: DeviceOrientationCompassHeading) => this.orientation.next(data.magneticHeading),
          (error: any) => console.log('orientation error:', error)
        )
        this.orientationSubscription = this.deviceOrientation.watchHeading({frequency:1000}).subscribe(
          (data: DeviceOrientationCompassHeading) => this.orientation.next(data.magneticHeading)
        )*/
        return resolve(true)
      } catch (ex) {
        //TODO: Log service integration
        console.error('orientation.service/startCompass error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
   * Stop Compass
   */
  async stopCompass() : Promise<AsyncResponse>{
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(this.orientationSubscription != null) this.orientationSubscription.unsubscribe()
      } catch (ex) {
        //TODO: Log service integration
        console.error('orientation.service/stopCompass error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  getOrientation()
  {
    return this.orientation.value
  }

}
