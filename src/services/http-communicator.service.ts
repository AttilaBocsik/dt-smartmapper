//NG4 core imports
import { Injectable } from '@angular/core';
import { Http, Response, Headers, RequestOptions } from '@angular/http';
import { Observable } from 'rxjs/Rx';
import { AsyncResponse } from '../models/async-response.model'

@Injectable()
export class HttpCommunicatorService {

  constructor(/*private s: StoreService,*/ private http:Http){

  }

  public async unauthorizedRequest(method:String, requestData: Object, backendHost: String, backendPort: Number, url:String, timeout: Number) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async (resolve:Function, reject:Function) => {
      if(method == 'POST' || method == 'PUT')
      {
        try {
          let headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8' })
          let options = new RequestOptions({ headers: headers })
          let body = JSON.stringify(requestData)
          //Create http request Observable
          let obs = this.http.post('https://'+backendHost+':'+backendPort+url,body,options)
                             .map((res:Response) => res)
                             .catch((error:any) => Observable.throw(error.json().error || 'Request: Server error!'))

           let resultEvent = false
           setTimeout(() => {
             if(resultEvent != true)
             {
               subscribedObs.unsubscribe()
               return resolve({success: false, data: {}, message: 'connectionError'})
             }
           }, timeout)
           //subscribe to the http events
           let subscribedObs = obs.subscribe(
             results => {
               resultEvent = true
               let status = results.status
               let body   = results.json()
               if(status == 200)
               {
                   if(body.success)
                   {
                     return resolve({success: true, data: body.data, message: ''})
                   } else {
                     return resolve({success: false, data: {}, message: body.message})
                   }
               } else {
                 return resolve({success: false, data: {}, message: 'serverError'})
               }
             },
             err => {
               resultEvent = true
                 return resolve({success: false, data: {}, message: err})
             });
        } catch(ex)
        {
          console.error('HttpAuthCommunicator: Request error, Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
      } else if(method == 'GET')
      {
        return resolve({success: false, data: {}, message: 'applicationError'})
      } else {
        console.error('HttpAuthCommunicator: Unknown method request type: ', method)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  public async authorizedRequest(method:String, authHeader: String, requestData: Object, backendHost: String, backendPort: Number, url:String, timeout: Number): Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async (resolve:Function, reject:Function) => {
      if(method == 'POST' || method == 'PUT')
      {
        try {
          let headers = new Headers({ 'Content-Type': 'application/json' , 'Authorization': authHeader})
          let options = new RequestOptions({ headers: headers })
          let body = JSON.stringify(requestData)
          //Create http request Observable
          let obs = this.http.post('https://'+backendHost+':'+backendPort+url,body,options)
                             .map((res:Response) => res)
                             .catch((error:any) => Observable.throw(error.json().error || 'Request: Server error!'))

           let resultEvent = false
           setTimeout(() => {
             if(resultEvent != true)
             {
               subscribedObs.unsubscribe()
               return resolve({success: false, data: {}, message: 'connectionError'})
             }
           }, timeout)
           //subscribe to the http events
           let subscribedObs = obs.subscribe(
             results => {
               resultEvent = true
               let status = results.status
               let body   = results.json()
               if(status == 200)
               {
                   if(body.success)
                   {
                     return resolve({success: true, data: body.data, message: {}})
                   } else {
                     return resolve({success: false, data: {}, message: body.message})
                   }
               } else {
                 return resolve({success: false, data: {}, message: 'serverError'})
               }
             },
             err => {
               resultEvent = true
              return resolve({success: false, data: {}, message: err})
             });
        } catch(ex)
        {
          console.error('HttpAuthCommunicator: Request error, Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
      } else if(method == 'GET')
      {
        return resolve({success: false, data: {}, message: 'applicationError'})
      } else {
        console.error('HttpAuthCommunicator: Unknown method request type: ', method)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
}
