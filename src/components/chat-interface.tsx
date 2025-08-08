'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, FileText, User, Bot, Brain, ExternalLink, AlertCircle } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  timestamp: Date
  // Agentic workflow data
  assigned_agent?: string
  classified_intent?: string
  confidence_scores?: Record<string, number>
  quick_actions?: QuickAction[]
  suggested_forms?: FormSuggestion[]
  agent_decisions?: AgentDecision[]
  errors?: string[]
}

interface QuickAction {
  label: string
  description: string
  action_type: string
  url?: string
  metadata?: Record<string, unknown>
}

interface FormSuggestion {
  name: string
  description: string
  url?: string
  requirements: string[]
  category: string
}

interface AgentDecision {
  agent_type: string
  decision: string
  confidence: number
  reasoning: string
  timestamp: string
}

interface StaticQuickAction {
  label: string
  query: string
  icon: React.ReactElement
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([])

  // Add initial message after hydration
  useEffect(() => {
    setMessages([{
      id: uuidv4(),
      role: 'assistant',
      content: 'Hello! I\'m your Denbury Condominium assistant. I can help you with building policies, forms, meeting minutes, and more. What would you like to know?',
      timestamp: new Date()
    }])
  }, [])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showAgentDetails, setShowAgentDetails] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const staticQuickActions: StaticQuickAction[] = [
    {
      label: 'Pet Policy',
      query: 'What is the policy regarding pets in the building?',
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Repair Forms',
      query: 'How do I submit a repair request?',
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Guest Suite',
      query: 'How can I book the guest suite?',
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Board Meeting',
      query: 'When is the next board meeting?',
      icon: <FileText className="w-4 h-4" />
    }
  ]

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const sendMessage = async (messageContent: string) => {
    if (!messageContent.trim() || isLoading) return

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: messageContent,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      // Use the new agentic chat endpoint
      const response = await fetch('http://localhost:8000/api/agentic/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: messageContent,
          chat_history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })) // Last 10 messages
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to send message')
      }

      const data = await response.json()
      
      // Create sources array from retrieved documents
      const sources = data.retrieved_documents?.map((doc: { title: string; url?: string }) => 
        doc.url ? `${doc.title} - ${doc.url}` : doc.title
      ) || []
      
      const assistantMessage: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: data.response,
        sources: sources,
        timestamp: new Date(),
        // Agentic workflow data
        assigned_agent: data.assigned_agent,
        classified_intent: data.classified_intent,
        confidence_scores: data.confidence_scores,
        quick_actions: data.quick_actions,
        suggested_forms: data.suggested_forms,
        agent_decisions: data.agent_decisions,
        errors: data.errors
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  const handleStaticQuickAction = (query: string) => {
    sendMessage(query)
  }

  const handleDynamicQuickAction = (action: QuickAction) => {
    if (action.url && action.action_type === 'form') {
      // Open form in new tab
      window.open(action.url, '_blank')
    } else if (action.url && action.action_type === 'document') {
      // Open document in new tab
      window.open(action.url, '_blank')
    } else if (action.url && action.action_type === 'contact') {
      // Handle contact action
      window.open(action.url, '_blank')
    } else {
      // Default: send as chat message
      sendMessage(`Tell me more about: ${action.label}`)
    }
  }

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto bg-background">
      <header className="border-b p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Denbury Condominium Assistant</h1>
            <p className="text-sm text-muted-foreground">AI-powered assistant with specialized expertise</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAgentDetails(!showAgentDetails)}
          >
            <Brain className="w-4 h-4 mr-2" />
            {showAgentDetails ? 'Hide' : 'Show'} AI Details
          </Button>
        </div>
      </header>

      <ScrollArea ref={scrollAreaRef} className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start gap-3 ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div className={`flex items-start gap-3 max-w-[80%] ${
                message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}>
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {message.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <Card className={`${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted'
                }`}>
                  <CardContent className="p-3">
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    
                    {/* Agent Details (only for assistant messages) */}
                    {message.role === 'assistant' && showAgentDetails && (message.assigned_agent || message.classified_intent) && (
                      <div className="mt-2 pt-2 border-t border-border/50">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <Brain className="w-3 h-3" />
                          <span className="font-medium">AI Analysis:</span>
                        </div>
                        {message.classified_intent && (
                          <p className="text-xs text-muted-foreground">
                            Intent: <span className="font-medium">{message.classified_intent}</span>
                          </p>
                        )}
                        {message.assigned_agent && (
                          <p className="text-xs text-muted-foreground">
                            Agent: <span className="font-medium">{message.assigned_agent.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Error Messages */}
                    {message.errors && message.errors.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-border/50">
                        <div className="flex items-center gap-2 text-xs text-red-500 mb-1">
                          <AlertCircle className="w-3 h-3" />
                          <span className="font-medium">Issues:</span>
                        </div>
                        <ul className="text-xs space-y-1">
                          {message.errors.map((error, index) => (
                            <li key={index} className="text-red-500">{error}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Form Suggestions */}
                    {message.suggested_forms && message.suggested_forms.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-muted-foreground mb-2">📋 Suggested Forms:</p>
                        <div className="space-y-2">
                          {message.suggested_forms.map((form, index) => (
                            <div key={index} className="bg-blue-50 dark:bg-blue-950 p-2 rounded text-xs">
                              <p className="font-medium text-blue-700 dark:text-blue-300">{form.name}</p>
                              <p className="text-blue-600 dark:text-blue-400 text-[11px]">{form.description}</p>
                              {form.requirements.length > 0 && (
                                <p className="text-blue-500 dark:text-blue-500 text-[11px] mt-1">
                                  Required: {form.requirements.join(', ')}
                                </p>
                              )}
                              {form.url && (
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="mt-2 h-6 text-[11px]"
                                  onClick={() => window.open(form.url, '_blank')}
                                >
                                  <ExternalLink className="w-3 h-3 mr-1" />
                                  Access Form
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Dynamic Quick Actions */}
                    {message.quick_actions && message.quick_actions.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-muted-foreground mb-2">⚡ Quick Actions:</p>
                        <div className="flex flex-wrap gap-1">
                          {Array.from(new Set(message.quick_actions.map(a => a.label)))
                            .map(label => message.quick_actions!.find(a => a.label === label)!)
                            .map((action, index) => (
                            <Button
                              key={`${action.label}-${index}`}
                              variant="outline"
                              size="sm"
                              className="h-6 text-[11px]"
                              onClick={() => handleDynamicQuickAction(action)}
                            >
                              {action.action_type === 'form' && <FileText className="w-3 h-3 mr-1" />}
                              {action.action_type === 'document' && <FileText className="w-3 h-3 mr-1" />}
                              {action.action_type === 'contact' && <Send className="w-3 h-3 mr-1" />}
                              {action.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Sources */}
                    {message.sources && message.sources.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-border/50">
                        <p className="text-xs font-medium text-muted-foreground mb-1">📚 Sources:</p>
                        <ul className="text-xs space-y-1">
                          {message.sources.map((source, index) => (
                            <li key={index} className="flex items-center gap-1 text-muted-foreground">
                              <FileText className="w-3 h-3" />
                              {source}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    <p className="text-xs text-muted-foreground mt-2">
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <Card className="bg-muted">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                    <p className="text-sm">Thinking...</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="border-t p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {staticQuickActions.map((action, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => handleStaticQuickAction(action.query)}
              disabled={isLoading}
              className="text-xs"
            >
              {action.icon}
              {action.label}
            </Button>
          ))}
        </div>
        
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything about the building - I'll route you to the right expert..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" disabled={isLoading || !input.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  )
}