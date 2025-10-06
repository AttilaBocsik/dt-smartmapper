import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'

@Injectable()
export class Layer {


  constructor()
  {

  }

  async getFeatureListFromLocalDb() : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {

      } catch(ex) {
        //TODO: Log service integration
      }
    })
  }

  async startCloudFeatureStream() : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {

      } catch(ex) {
        //TODO: Log service integration
      }
    })
  }

}
