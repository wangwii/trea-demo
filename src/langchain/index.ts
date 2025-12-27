import { ChatOpenAI } from '@langchain/openai'
import { ChatPromptTemplate } from '@langchain/core/prompts'
import { StringOutputParser } from '@langchain/core/output_parsers'

export class LangChainService {
  private model: ChatOpenAI

  constructor() {
    this.model = new ChatOpenAI({
      apiKey: import.meta.env.VITE_OPENAI_API_KEY,
      model: 'gpt-3.5-turbo'
    })
  }

  async generateResponse(prompt: string): Promise<string> {
    const chatPrompt = ChatPromptTemplate.fromMessages([
      ['system', 'You are a helpful assistant.'],
      ['human', '{input}']
    ])

    const chain = chatPrompt.pipe(this.model).pipe(new StringOutputParser())

    const result = await chain.invoke({ input: prompt })
    return result
  }
}

export const langChainService = new LangChainService()
