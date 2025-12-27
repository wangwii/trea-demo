import axios from 'axios'

interface DingTalkLoginParams {
  appid: string
  redirect_uri: string
  response_type: string
  scope: string
  state: string
}

interface DingTalkTokenResponse {
  access_token: string
  expires_in: number
  refresh_token: string
  openid: string
  unionid: string
  scope: string
}

interface DingTalkUserInfoResponse {
  errcode: number
  errmsg: string
  nick: string
  openid: string
  unionid: string
  avatarUrl: string
  mobile: string
  stateCode: string
  email: string
  title: string
  jobNumber: string
  orgName: string
  deptName: string
}

export class DingTalkService {
  private readonly appId: string
  private readonly appSecret: string
  private readonly baseUrl: string

  constructor() {
    this.appId = import.meta.env.VITE_DINGTALK_APP_ID || ''
    this.appSecret = import.meta.env.VITE_DINGTALK_APP_SECRET || ''
    this.baseUrl = 'https://api.dingtalk.com/v1.0'
  }

  getLoginUrl(redirectUri: string, state: string = 'STATE'): string {
    const params: DingTalkLoginParams = {
      appid: this.appId,
      redirect_uri: encodeURIComponent(redirectUri),
      response_type: 'code',
      scope: 'openid',
      state: state
    }

    const queryString = new URLSearchParams(params as any).toString()
    return `https://login.dingtalk.com/oauth2/auth?${queryString}`
  }

  async getAccessToken(code: string): Promise<DingTalkTokenResponse> {
    const url = `${this.baseUrl}/oauth2/user_access_token`
    const response = await axios.post(url, {
      clientId: this.appId,
      clientSecret: this.appSecret,
      code: code,
      grantType: 'authorization_code'
    })
    return response.data
  }

  async getUserInfo(accessToken: string): Promise<DingTalkUserInfoResponse> {
    const url = `${this.baseUrl}/contact/users/me`
    const response = await axios.get(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    })
    return response.data
  }

  async refreshAccessToken(refreshToken: string): Promise<DingTalkTokenResponse> {
    const url = `${this.baseUrl}/oauth2/user_refresh_token`
    const response = await axios.post(url, {
      clientId: this.appId,
      clientSecret: this.appSecret,
      refreshToken: refreshToken,
      grantType: 'refresh_token'
    })
    return response.data
  }
}

export const dingtalkService = new DingTalkService()
