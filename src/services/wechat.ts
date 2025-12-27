import axios from 'axios'

interface WechatLoginParams {
  appid: string
  redirect_uri: string
  response_type: string
  scope: string
  state: string
  connect_redirect?: string
}

interface WechatTokenResponse {
  access_token: string
  expires_in: number
  refresh_token: string
  openid: string
  scope: string
  unionid?: string
}

interface WechatUserInfoResponse {
  openid: string
  nickname: string
  sex: number
  province: string
  city: string
  country: string
  headimgurl: string
  privilege: string[]
  unionid?: string
}

export class WechatService {
  private readonly appId: string
  private readonly appSecret: string
  private readonly baseUrl: string

  constructor() {
    this.appId = import.meta.env.VITE_WECHAT_APP_ID || ''
    this.appSecret = import.meta.env.VITE_WECHAT_APP_SECRET || ''
    this.baseUrl = 'https://api.weixin.qq.com/sns'
  }

  getLoginUrl(redirectUri: string, state: string = 'STATE'): string {
    const params: WechatLoginParams = {
      appid: this.appId,
      redirect_uri: encodeURIComponent(redirectUri),
      response_type: 'code',
      scope: 'snsapi_login',
      state: state
    }

    const queryString = new URLSearchParams(params as any).toString()
    return `https://open.weixin.qq.com/connect/qrconnect?${queryString}#wechat_redirect`
  }

  async getAccessToken(code: string): Promise<WechatTokenResponse> {
    const url = `${this.baseUrl}/oauth2/access_token`
    const response = await axios.get(url, {
      params: {
        appid: this.appId,
        secret: this.appSecret,
        code: code,
        grant_type: 'authorization_code'
      }
    })
    return response.data
  }

  async getUserInfo(accessToken: string, openid: string): Promise<WechatUserInfoResponse> {
    const url = `${this.baseUrl}/userinfo`
    const response = await axios.get(url, {
      params: {
        access_token: accessToken,
        openid: openid,
        lang: 'zh_CN'
      }
    })
    return response.data
  }

  async refreshAccessToken(refreshToken: string): Promise<WechatTokenResponse> {
    const url = `${this.baseUrl}/oauth2/refresh_token`
    const response = await axios.get(url, {
      params: {
        appid: this.appId,
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      }
    })
    return response.data
  }

  async verifyToken(accessToken: string, openid: string): Promise<boolean> {
    try {
      const url = `${this.baseUrl}/auth`
      const response = await axios.get(url, {
        params: {
          access_token: accessToken,
          openid: openid
        }
      })
      return response.data.errcode === 0
    } catch (error) {
      return false
    }
  }
}

export const wechatService = new WechatService()
